<?php
/**
 * Builds wordpress/acf/acf-import.json from definitions.php.
 *
 *   php wordpress/acf/build-acf-json.php
 *
 * Import the result in WP Admin → ACF → Tools → Import (ACF Pro 6.2+): it creates the
 * post types, the options page and all field groups as normal, editable ACF items.
 * Runs outside WordPress: the few WP/ACF functions definitions.php calls are stubbed.
 */

define( 'ABSPATH', __DIR__ );

$collected = array(
	'post_types' => array(),
	'groups'     => array(),
	'options'    => array(),
	'hooks'      => array(),
);

function __( $s ) {
	return $s;
}
function add_action( $hook, $fn ) {
	$GLOBALS['collected']['hooks'][] = $fn;
}
function register_post_type( $type, $args ) {
	$GLOBALS['collected']['post_types'][ $type ] = $args;
}
function acf_add_local_field_group( $group ) {
	$GLOBALS['collected']['groups'][] = $group;
}
function acf_add_options_page( $args ) {
	$GLOBALS['collected']['options'][] = $args;
}

require __DIR__ . '/definitions.php';
foreach ( $collected['hooks'] as $fn ) {
	$fn();
}

/** Flexible Content layouts are keyed by layout key in ACF exports. */
function ssl_build_fields( $fields ) {
	$out = array();
	foreach ( $fields as $field ) {
		if ( ! empty( $field['sub_fields'] ) ) {
			$field['sub_fields'] = ssl_build_fields( $field['sub_fields'] );
		}
		if ( ! empty( $field['layouts'] ) ) {
			$layouts = array();
			foreach ( $field['layouts'] as $layout ) {
				$layout['sub_fields']      = ssl_build_fields( $layout['sub_fields'] );
				$layout += array( 'min' => '', 'max' => '' );
				$layouts[ $layout['key'] ] = $layout;
			}
			$field['layouts'] = $layouts;
		}
		$out[] = $field;
	}
	return $out;
}

$export = array();

/* --- Post types (ACF "Post Types" format) --- */
foreach ( $collected['post_types'] as $type => $a ) {
	$public_url = ! isset( $a['publicly_queryable'] ) || $a['publicly_queryable'];
	$export[]   = array(
		'key'                      => 'post_type_ssl_' . $type,
		'title'                    => $a['labels']['name'],
		'menu_order'               => 0,
		'active'                   => true,
		'post_type'                => $type,
		'advanced_configuration'   => true,
		'import_source'            => '',
		'import_date'              => '',
		'labels'                   => $a['labels'],
		'description'              => '',
		'public'                   => true,
		'hierarchical'             => false,
		'exclude_from_search'      => ! empty( $a['exclude_from_search'] ),
		'publicly_queryable'       => $public_url,
		'show_ui'                  => true,
		'show_in_menu'             => true,
		'admin_menu_parent'        => '',
		'show_in_admin_bar'        => $public_url,
		'show_in_nav_menus'        => $public_url,
		'show_in_rest'             => true,
		'rest_base'                => $a['rest_base'],
		'rest_namespace'           => 'wp/v2',
		'rest_controller_class'    => 'WP_REST_Posts_Controller',
		'menu_position'            => $a['menu_position'],
		'menu_icon'                => $a['menu_icon'],
		'rename_capabilities'      => false,
		'singular_capability_name' => 'post',
		'plural_capability_name'   => 'posts',
		'supports'                 => $a['supports'],
		'taxonomies'               => '',
		'has_archive'              => false,
		'has_archive_slug'         => '',
		'rewrite'                  => is_array( $a['rewrite'] )
			? array(
				'permalink_rewrite' => 'custom_permalink',
				'slug'              => $a['rewrite']['slug'],
				'with_front'        => '0',
				'feeds'             => '0',
				'pages'             => '1',
			)
			: array( 'permalink_rewrite' => 'no_permalink' ),
		'query_var'                => $public_url ? 'post_type_key' : 'none',
		'query_var_name'           => '',
		'can_export'               => true,
		'delete_with_user'         => false,
		'register_meta_box_cb'     => '',
		'enter_title_here'         => 'team' === $type ? 'Name' : '',
	);
}

/* --- Options page (ACF "Options Pages" format) --- */
foreach ( $collected['options'] as $o ) {
	$export[] = array(
		// Fixed key: re-importing updates the page created by earlier imports (was "Site Settings").
		'key'                    => 'ui_options_page_ssl_site_settings',
		'title'                  => $o['page_title'],
		'active'                 => true,
		'menu_order'             => 0,
		'page_title'             => $o['page_title'],
		'menu_slug'              => $o['menu_slug'],
		'parent_slug'            => 'none',
		'advanced_configuration' => true,
		'icon_url'               => $o['icon_url'],
		'menu_title'             => $o['menu_title'],
		'position'               => $o['position'],
		'redirect'               => false,
		'description'            => '',
		'update_button'          => 'Update',
		'updated_message'        => 'Options Updated',
		'capability'             => $o['capability'],
		'data_storage'           => 'options',
		'post_id'                => '',
		'autoload'               => false,
	);
}

/* --- Field groups --- */
foreach ( $collected['groups'] as $g ) {
	$g['fields']         = ssl_build_fields( $g['fields'] );
	$g['hide_on_screen'] = $g['hide_on_screen'] ?? '';
	$g['description']    = '';
	$export[]            = $g;
}

$file = __DIR__ . '/acf-import.json';
file_put_contents( $file, json_encode( $export, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) );

printf(
	"Wrote %s: %d post types, %d options page(s), %d field groups.\n",
	$file,
	count( $collected['post_types'] ),
	count( $collected['options'] ),
	count( $collected['groups'] )
);
