<?php
/**
 * Source of truth for the ACF import file (acf-import.json). Not deployed:
 * run `php wordpress/acf/build-acf-json.php` after changing it, then import the JSON
 * in WP Admin → ACF → Tools → Import.
 */

/* ##########################################################################
 * Headless content model for the SSL Next.js frontend
 * - Custom post types: case, service, industry, team, destination
 * - ACF field groups (registered in code, not editable in the ACF screens):
 *   CPT detail fields, Post "location", the page builders
 *   (page_builder, page_builder_case, page_builder_service, page_builder_industry, page_builder_destination)
 * - ACF options page "Site Settings" (header + footer)
 * Field names must match the frontend (frontend/SECTIONS.md). Requires ACF Pro.
 * After uploading: Settings -> Permalinks -> Save.
 * ######################################################################## */

/* ======================================================================
 * 1. Custom post types
 * ==================================================================== */

/**
 * Builds the register_post_type() labels from a singular/plural pair.
 */
function ssl_hc_labels( $singular, $plural ) {
	return array(
		'name'               => $plural,
		'singular_name'      => $singular,
		'menu_name'          => $plural,
		'add_new'            => __( 'Add New', 'ssl' ),
		'add_new_item'       => sprintf( __( 'Add New %s', 'ssl' ), $singular ),
		'edit_item'          => sprintf( __( 'Edit %s', 'ssl' ), $singular ),
		'new_item'           => sprintf( __( 'New %s', 'ssl' ), $singular ),
		'view_item'          => sprintf( __( 'View %s', 'ssl' ), $singular ),
		'search_items'       => sprintf( __( 'Search %s', 'ssl' ), $plural ),
		'not_found'          => sprintf( __( 'No %s found', 'ssl' ), strtolower( $plural ) ),
		'not_found_in_trash' => sprintf( __( 'No %s found in Trash', 'ssl' ), strtolower( $plural ) ),
		'all_items'          => sprintf( __( 'All %s', 'ssl' ), $plural ),
	);
}

function ssl_hc_register_post_types() {
	// Entries with their own page on the frontend.
	$with_pages = array(
		'case'     => array(
			'labels'   => ssl_hc_labels( 'Customer Case', 'Customer Cases' ),
			'rest'     => 'cases',
			'slug'     => 'customer-cases',
			'icon'     => 'dashicons-portfolio',
			'supports' => array( 'title', 'editor', 'thumbnail', 'revisions' ),
		),
		'service'  => array(
			'labels'   => ssl_hc_labels( 'Service', 'Services' ),
			'rest'     => 'services',
			'slug'     => 'solutions',
			'icon'     => 'dashicons-car',
			'supports' => array( 'title', 'editor', 'excerpt', 'thumbnail', 'page-attributes', 'revisions' ),
		),
		'industry' => array(
			'labels'   => ssl_hc_labels( 'Industry', 'Industries' ),
			'rest'     => 'industries',
			'slug'     => 'industries',
			'icon'     => 'dashicons-building',
			'supports' => array( 'title', 'editor', 'excerpt', 'thumbnail', 'page-attributes', 'revisions' ),
		),
		'destination' => array(
			'labels'   => ssl_hc_labels( 'Destination', 'Destinations' ),
			'rest'     => 'destinations',
			'slug'     => 'destinations',
			'icon'     => 'dashicons-location-alt',
			'supports' => array( 'title', 'editor', 'excerpt', 'thumbnail', 'page-attributes', 'revisions' ),
		),
	);

	foreach ( $with_pages as $type => $cpt ) {
		register_post_type(
			$type,
			array(
				'labels'        => $cpt['labels'],
				'public'        => true,
				'show_in_rest'  => true,
				'rest_base'     => $cpt['rest'],
				'has_archive'   => false,
				'hierarchical'  => false,
				'menu_icon'     => $cpt['icon'],
				'menu_position' => 21,
				'supports'      => $cpt['supports'],
				'rewrite'       => array(
					'slug'       => $cpt['slug'],
					'with_front' => false,
				),
			)
		);
	}

	// Data-only entries: listed in sections, no page of their own.
	$data_only = array(
		'team'        => array(
			'labels'   => ssl_hc_labels( 'Team Member', 'Team Members' ),
			'rest'     => 'team',
			'icon'     => 'dashicons-groups',
			'supports' => array( 'title', 'thumbnail', 'page-attributes' ),
		),
	);

	foreach ( $data_only as $type => $cpt ) {
		register_post_type(
			$type,
			array(
				'labels'              => $cpt['labels'],
				'public'              => true, // readable through the REST API …
				'publicly_queryable'  => false, // … but no front-end URL
				'exclude_from_search' => true,
				'show_in_nav_menus'   => false,
				'show_in_rest'        => true,
				'rest_base'           => $cpt['rest'],
				'has_archive'         => false,
				'rewrite'             => false,
				'menu_icon'           => $cpt['icon'],
				'menu_position'       => 22,
				'supports'            => $cpt['supports'],
			)
		);
	}
}
add_action( 'init', 'ssl_hc_register_post_types' );

/* ======================================================================
 * 2. ACF field helpers
 *    Keys are derived from a prefix + field name, so they stay stable and
 *    unique even though the same layouts are used by four page builders.
 * ==================================================================== */

function ssl_hc_field( $prefix, $type, $name, $label, $args = array() ) {
	return array_merge(
		array(
			'key'   => "field_{$prefix}_{$name}",
			'name'  => $name,
			'label' => $label,
			'type'  => $type,
		),
		$args
	);
}

function ssl_hc_text( $p, $name, $label, $instructions = '' ) {
	return ssl_hc_field( $p, 'text', $name, $label, array( 'instructions' => $instructions ) );
}

/** Textarea without automatic <br>/<p>: the frontend keeps line breaks itself. */
function ssl_hc_textarea( $p, $name, $label, $instructions = '', $rows = 3 ) {
	return ssl_hc_field(
		$p,
		'textarea',
		$name,
		$label,
		array(
			'instructions' => $instructions,
			'rows'         => $rows,
			'new_lines'    => '',
		)
	);
}

/** Title field: *asterisks* highlight words in the design's grey-blue. */
function ssl_hc_title( $p, $name = 'title', $label = 'Title' ) {
	return ssl_hc_textarea( $p, $name, $label, __( 'Wrap words in *asterisks* to highlight them. Line breaks are kept.', 'ssl' ), 2 );
}

function ssl_hc_image( $p, $name, $label, $instructions = '', $svg_only = false ) {
	return ssl_hc_field(
		$p,
		'image',
		$name,
		$label,
		array(
			'instructions'  => $instructions,
			'return_format' => 'array',
			'preview_size'  => $svg_only ? 'thumbnail' : 'medium',
			'library'       => 'all',
			'mime_types'    => $svg_only ? 'svg' : '',
		)
	);
}

function ssl_hc_link( $p, $name, $label, $instructions = '' ) {
	return ssl_hc_field(
		$p,
		'link',
		$name,
		$label,
		array(
			'instructions'  => $instructions,
			'return_format' => 'array',
		)
	);
}

function ssl_hc_relationship( $p, $name, $label, $post_type, $instructions = '' ) {
	return ssl_hc_field(
		$p,
		'relationship',
		$name,
		$label,
		array(
			'instructions'  => $instructions,
			'post_type'     => (array) $post_type,
			'filters'       => array( 'search' ),
			'return_format' => 'id',
		)
	);
}

function ssl_hc_repeater( $p, $name, $label, $sub_fields, $button = 'Add row', $layout = 'block' ) {
	return ssl_hc_field(
		$p,
		'repeater',
		$name,
		$label,
		array(
			'layout'       => $layout,
			'button_label' => $button,
			'sub_fields'   => $sub_fields,
		)
	);
}

function ssl_hc_select( $p, $name, $label, $choices, $default = '' ) {
	return ssl_hc_field(
		$p,
		'select',
		$name,
		$label,
		array(
			'choices'       => $choices,
			'default_value' => $default,
			'return_format' => 'value',
			'ui'            => 0,
		)
	);
}

function ssl_hc_true_false( $p, $name, $label ) {
	return ssl_hc_field( $p, 'true_false', $name, $label, array( 'ui' => 1 ) );
}

function ssl_hc_number( $p, $name, $label, $instructions = '' ) {
	return ssl_hc_field( $p, 'number', $name, $label, array( 'instructions' => $instructions ) );
}

/** Button = its own text field + a link (the link's own text is used when the text is empty). */
function ssl_hc_button( $p, $name, $label, $placeholder = '' ) {
	return ssl_hc_field(
		$p,
		'group',
		$name,
		$label,
		array(
			'layout'     => 'block',
			'sub_fields' => array(
				ssl_hc_field( "{$p}_{$name}", 'text', 'title', 'Button text', array( 'placeholder' => $placeholder, 'wrapper' => array( 'width' => '40' ) ) ),
				ssl_hc_field( "{$p}_{$name}", 'link', 'link', 'Link', array( 'return_format' => 'array', 'wrapper' => array( 'width' => '60' ) ) ),
			),
		)
	);
}

function ssl_hc_group( $key, $title, $fields, $location, $menu_order = 0 ) {
	return array(
		'key'                   => "group_{$key}",
		'title'                 => $title,
		'fields'                => $fields,
		'location'              => $location,
		'menu_order'            => $menu_order,
		'position'              => 'normal',
		'style'                 => 'default',
		'label_placement'       => 'top',
		'instruction_placement' => 'label',
		'active'                => true,
		'show_in_rest'          => 1,
	);
}

/** location rule: post_type == $type */
function ssl_hc_on_post_type( $type ) {
	return array(
		array(
			array(
				'param'    => 'post_type',
				'operator' => '==',
				'value'    => $type,
			),
		),
	);
}

/** ISO country code → name, from countries.json next to this file. */
function ssl_hc_country_choices() {
	$file = __DIR__ . '/countries.json';
	return file_exists( $file ) ? json_decode( file_get_contents( $file ), true ) : array();
}

/* ======================================================================
 * 3. Page builder layouts (shared by pages and the CPT builders)
 *    Layout names = frontend section names (components/major/PageBuilder.jsx).
 * ==================================================================== */

function ssl_hc_layout( $builder, $name, $label, $sub_fields ) {
	return array(
		'key'        => "layout_{$builder}_{$name}",
		'name'       => $name,
		'label'      => $label,
		'display'    => 'block',
		'sub_fields' => $sub_fields,
	);
}

function ssl_hc_layouts( $b ) {
	$l = array();

	$p                   = "{$b}_home_hero";
	$l['home_hero'] = ssl_hc_layout(
		$b,
		'home_hero',
		'Home hero',
		array(
			ssl_hc_field(
				$p,
				'file',
				'background_video',
				'Background video',
				array(
					'instructions'  => __( 'Optional. MP4 or WebM, plays muted and looped (keep it short and small, ideally under 10 MB). The background image is shown while the video loads and whenever there is no video.', 'ssl' ),
					'return_format' => 'array',
					'library'       => 'all',
					'mime_types'    => 'mp4,webm',
				)
			),
			ssl_hc_image( $p, 'background_image', 'Background image (also the video fallback)', '1440 × 820 or larger.' ),
			ssl_hc_text( $p, 'title', 'Title', 'e.g. "We create value".' ),
			ssl_hc_text( $p, 'title_alt', 'Animated alternative title', 'Optional. The title animates letter by letter to this text, e.g. "Beyond Borders".' ),
			ssl_hc_textarea( $p, 'intro', 'Intro' ),
			ssl_hc_link( $p, 'button', 'Button' ),
			ssl_hc_text( $p, 'scroll_label', 'Scroll hint', 'e.g. "SCROLL DOWN". Empty = hidden.' ),
		)
	);

	$p                          = "{$b}_services_section";
	$l['services_section'] = ssl_hc_layout(
		$b,
		'services_section',
		'Services carousel',
		array(
			ssl_hc_relationship( $p, 'services', 'Services', 'service', 'Which services to show, in this order. Empty = all services (sorted by Order). Place right after the Home hero.' ),
			ssl_hc_text( $p, 'link_label', 'Card link label', 'e.g. "Learn more".' ),
		)
	);

	$p                       = "{$b}_intro_section";
	$l['intro_section'] = ssl_hc_layout(
		$b,
		'intro_section',
		'Intro',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow', 'e.g. "WHO WE ARE".' ),
			ssl_hc_title( $p ),
			ssl_hc_textarea( $p, 'lead', 'Lead (bold paragraph)' ),
			ssl_hc_textarea( $p, 'text', 'Text', '', 4 ),
			ssl_hc_link( $p, 'button', 'Button' ),
		)
	);

	$p                         = "{$b}_counter_section";
	$l['counter_section'] = ssl_hc_layout(
		$b,
		'counter_section',
		'Counters (Trusted across borders)',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_link( $p, 'button', 'Button' ),
			ssl_hc_repeater(
				$p,
				'counters',
				'Counters',
				array(
					ssl_hc_text( "{$p}_counters", 'label', 'Label', 'e.g. "COUNTRIES SERVED".' ),
					ssl_hc_text( "{$p}_counters", 'value', 'Value', 'e.g. "100" or "35K".' ),
					ssl_hc_true_false( "{$p}_counters", 'show_plus', 'Show "+"' ),
				),
				'Add counter',
				'table'
			),
		)
	);

	$p                         = "{$b}_markets_section";
	$l['markets_section'] = ssl_hc_layout(
		$b,
		'markets_section',
		'Markets (globe + destinations)',
		array(
			ssl_hc_field( $p, 'message', 'markets_note', 'Destinations', array( 'message' => __( 'The list, the highlighted country borders and the pins on the globe come from Destinations (sorted by Order). Place this section after the Counters section.', 'ssl' ) ) ),
			ssl_hc_text( $p, 'title', 'Title', 'e.g. "We connect markets worldwide".' ),
			ssl_hc_text( $p, 'drag_label', 'Drag hint', 'e.g. "Drag".' ),
			ssl_hc_text( $p, 'legend_road', 'Legend: road transport' ),
			ssl_hc_text( $p, 'legend_sea', 'Legend: sea & air freight' ),
			ssl_hc_text( $p, 'legend_liner', 'Legend: liner agency' ),
			ssl_hc_text( $p, 'region_europe', 'Column heading: Europe' ),
			ssl_hc_text( $p, 'region_asia', 'Column heading: Asia & Middle East' ),
			ssl_hc_text( $p, 'region_africa', 'Column heading: Africa' ),
			ssl_hc_text( $p, 'region_americas', 'Column heading: Americas & Oceania' ),
		)
	);

	$p                             = "{$b}_casestudies_section";
	$l['casestudies_section'] = ssl_hc_layout(
		$b,
		'casestudies_section',
		'Customer cases',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_link( $p, 'button', 'Button', 'e.g. "All customer cases".' ),
			ssl_hc_relationship( $p, 'select_casestudy', 'Customer cases', 'case', 'Empty = the 6 latest cases.' ),
			ssl_hc_text( $p, 'read_more_label', 'Card button label', 'e.g. "Read full case".' ),
		)
	);

	$p                            = "{$b}_industries_section";
	$l['industries_section'] = ssl_hc_layout(
		$b,
		'industries_section',
		'Industries',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_textarea( $p, 'intro', 'Intro (right column)' ),
			ssl_hc_relationship( $p, 'industries', 'Industries', 'industry', 'Empty = all industries (sorted by Order).' ),
			ssl_hc_number( $p, 'default_active', 'Selected first', '1 = the first industry.' ),
			ssl_hc_text( $p, 'button_label', 'Button label', 'e.g. "Learn more".' ),
		)
	);

	$p                                = "{$b}_contact_finder_section";
	$l['contact_finder_section'] = ssl_hc_layout(
		$b,
		'contact_finder_section',
		'Find your contact',
		array(
			ssl_hc_image( $p, 'background_image', 'Background image' ),
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_textarea( $p, 'text', 'Text' ),
			ssl_hc_text( $p, 'panel_title', 'Panel title', 'e.g. "Find your contact".' ),
			ssl_hc_text( $p, 'select_label', 'Dropdown label', 'e.g. "I need help with".' ),
			ssl_hc_relationship( $p, 'services', 'Dropdown services', 'service', 'Each option lists the Team Members linked to that service. Empty = all services that have contacts.' ),
			ssl_hc_text( $p, 'footer_text', 'Footer text', 'e.g. "Not sure who to ask?".' ),
			ssl_hc_link( $p, 'button', 'Button', 'e.g. "Meet the whole team".' ),
		)
	);

	$p                          = "{$b}_insights_section";
	$l['insights_section'] = ssl_hc_layout(
		$b,
		'insights_section',
		'Insights (latest posts)',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_link( $p, 'button', 'Button', 'e.g. "View all insights".' ),
			ssl_hc_field(
				$p,
				'taxonomy',
				'category',
				'Category',
				array(
					'instructions'  => __( 'Optional: only posts from this category.', 'ssl' ),
					'taxonomy'      => 'category',
					'field_type'    => 'select',
					'allow_null'    => 1,
					'add_term'      => 0,
					'save_terms'    => 0,
					'load_terms'    => 0,
					'return_format' => 'id',
				)
			),
			ssl_hc_text( $p, 'badge_label', 'Badge label', 'e.g. "News".' ),
		)
	);

	$p                      = "{$b}_hero_section";
	$l['hero_section'] = ssl_hc_layout(
		$b,
		'hero_section',
		'Page hero',
		array(
			ssl_hc_image( $p, 'background_image', 'Background image', 'Empty = featured image.' ),
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p, 'title', 'Title (empty = page title)' ),
			ssl_hc_textarea( $p, 'intro', 'Intro' ),
			ssl_hc_link( $p, 'button', 'Button' ),
		)
	);

	$p                      = "{$b}_team_section";
	$l['team_section'] = ssl_hc_layout(
		$b,
		'team_section',
		'Our people (team members)',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_textarea( $p, 'intro', 'Intro' ),
			ssl_hc_relationship( $p, 'members', 'Team members', 'team', 'Which people to show, in this order. Empty = all team members (sorted by Order). Each card can be linked as /our-people#<slug>; the "Find your contact" arrows link there.' ),
		)
	);

	$p                         = "{$b}_content_section";
	$l['content_section'] = ssl_hc_layout(
		$b,
		'content_section',
		'Text content',
		array(
			ssl_hc_text( $p, 'eyebrow', 'Eyebrow' ),
			ssl_hc_title( $p ),
			ssl_hc_field(
				$p,
				'wysiwyg',
				'content',
				'Content',
				array(
					'tabs'         => 'all',
					'toolbar'      => 'full',
					'media_upload' => 1,
				)
			),
		)
	);

	return $l;
}

/** Flexible Content field with every layout. */
function ssl_hc_builder_field( $name, $label ) {
	return array(
		'key'          => "field_{$name}",
		'name'         => $name,
		'label'        => $label,
		'type'         => 'flexible_content',
		'button_label' => __( 'Add section', 'ssl' ),
		'layouts'      => ssl_hc_layouts( $name ),
	);
}

/* ======================================================================
 * 4. Field groups
 * ==================================================================== */

function ssl_hc_register_field_groups() {
	if ( ! function_exists( 'acf_add_local_field_group' ) ) {
		return;
	}

	$region_choices = array(
		'europe'   => 'Europe',
		'asia'     => 'Asia & Middle East',
		'africa'   => 'Africa',
		'americas' => 'Americas & Oceania',
	);
	$type_choices   = array(
		'road'  => 'Road transport',
		'sea'   => 'Sea & air freight',
		'liner' => 'Liner agency',
	);

	/* --- Page builders ------------------------------------------------ */

	acf_add_local_field_group(
		array_merge(
			ssl_hc_group( 'ssl_page_builder', 'Page Builder (Pages)', array( ssl_hc_builder_field( 'page_builder', 'Sections' ) ), ssl_hc_on_post_type( 'page' ), 10 ),
			array( 'hide_on_screen' => array() )
		)
	);
	acf_add_local_field_group( ssl_hc_group( 'ssl_page_builder_case', 'Page Builder (Customer Case)', array( ssl_hc_builder_field( 'page_builder_case', 'Sections' ) ), ssl_hc_on_post_type( 'case' ), 10 ) );
	acf_add_local_field_group( ssl_hc_group( 'ssl_page_builder_service', 'Page Builder (Service)', array( ssl_hc_builder_field( 'page_builder_service', 'Sections' ) ), ssl_hc_on_post_type( 'service' ), 10 ) );
	acf_add_local_field_group( ssl_hc_group( 'ssl_page_builder_industry', 'Page Builder (Industry)', array( ssl_hc_builder_field( 'page_builder_industry', 'Sections' ) ), ssl_hc_on_post_type( 'industry' ), 10 ) );
	acf_add_local_field_group( ssl_hc_group( 'ssl_page_builder_destination', 'Page Builder (Destination)', array( ssl_hc_builder_field( 'page_builder_destination', 'Sections' ) ), ssl_hc_on_post_type( 'destination' ), 10 ) );

	/* --- CPT details -------------------------------------------------- */

	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_case_details',
			'Customer Case details',
			array(
				ssl_hc_text( 'case', 'tags', 'Tags', 'Comma separated, e.g. "Sea freight, Liner agency".' ),
				ssl_hc_text( 'case', 'stat_value', 'Key figure', 'e.g. "19".' ),
				ssl_hc_text( 'case', 'stat_label', 'Key figure label', 'e.g. "days from Karlstad to Port Mellon".' ),
			),
			ssl_hc_on_post_type( 'case' )
		)
	);

	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_service_details',
			'Service details',
			array(
				ssl_hc_image( 'service', 'icon', 'Icon (SVG)', 'Recoloured automatically (blue / white).', true ),
				ssl_hc_textarea( 'service', 'short_description', 'Short description', 'Text on the homepage card.' ),
				ssl_hc_image( 'service', 'card_image', 'Card image', 'Optional. Default: the featured image.' ),
			),
			ssl_hc_on_post_type( 'service' )
		)
	);

	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_industry_details',
			'Industry details',
			array(
				ssl_hc_image( 'industry', 'icon', 'Icon (SVG)', 'Recoloured automatically (blue / white).', true ),
				ssl_hc_textarea( 'industry', 'short_description', 'Short description', 'Text in the homepage card. The featured image is the photo.' ),
			),
			ssl_hc_on_post_type( 'industry' )
		)
	);

	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_team_details',
			'Team member details',
			array(
				ssl_hc_text( 'team', 'role', 'Role', 'e.g. "Road transport specialist".' ),
				ssl_hc_text( 'team', 'location', 'Location', 'e.g. "Gothenburg".' ),
				ssl_hc_field( 'team', 'email', 'email', 'Email' ),
				ssl_hc_link( 'team', 'contact_link', 'Contact link (optional, overrides the email)' ),
				ssl_hc_relationship( 'team', 'services', 'Contact for services', 'service', 'Shown under these services in "Find your contact".' ),
			),
			ssl_hc_on_post_type( 'team' )
		)
	);

	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_destination_details',
			'Destination details',
			array(
				ssl_hc_field(
					'destination',
					'select',
					'countries',
					'Countries',
					array(
						'instructions'  => __( 'The title is the name shown in the list (e.g. "Poland" or "Central Europe"). Pick the country, or several for a region. Their real borders are highlighted on the globe and the pin goes in the middle. With no countries, set the pin position below (e.g. "Pacific Ocean"), or leave both empty for a list-only entry.', 'ssl' ),
						'choices'       => ssl_hc_country_choices(),
						'multiple'      => 1,
						'ui'            => 1,
						'ajax'          => 0,
						'allow_null'    => 1,
						'return_format' => 'value',
					)
				),
				ssl_hc_field(
					'destination',
					'number',
					'pin_lat',
					'Pin latitude (optional)',
					array(
						'instructions' => __( 'Leave empty to put the pin in the middle of the countries. Needed only for entries without countries (e.g. Pacific Ocean: 0 / -150). North and East are positive.', 'ssl' ),
						'min'          => -90,
						'max'          => 90,
						'step'         => 'any',
						'wrapper'      => array( 'width' => '50' ),
					)
				),
				ssl_hc_field(
					'destination',
					'number',
					'pin_lng',
					'Pin longitude (optional)',
					array(
						'min'     => -180,
						'max'     => 180,
						'step'    => 'any',
						'wrapper' => array( 'width' => '50' ),
					)
				),
				ssl_hc_textarea( 'destination', 'short_description', 'Short description', 'Intro on the destination page when its page builder is empty.' ),
				ssl_hc_select( 'destination', 'type', 'Service type (colour on the globe)', $type_choices, 'road' ),
				ssl_hc_select(
					'destination',
					'region',
					'List column',
					array( 'auto' => 'Automatic (from the countries\' continent)' ) + $region_choices,
					'auto'
				),
			),
			ssl_hc_on_post_type( 'destination' )
		)
	);

	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_post_details',
			'Post details',
			array(
				ssl_hc_text( 'post', 'location', 'Location', 'Shown after the category on insight cards, e.g. "Gothenburg".' ),
			),
			ssl_hc_on_post_type( 'post' ),
			20
		)
	);

	/* --- Site Settings (header + footer) ------------------------------- */

	$on_theme_options = array(
		array(
			array(
				'param'    => 'options_page',
				'operator' => '==',
				'value'    => 'theme-options',
			),
		),
	);

	/* --- Theme Options → Header --- */
	$h = 'header';
	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_header',
			'Header',
			array(
				ssl_hc_image( $h, 'logo', 'Logo' ),
				ssl_hc_field(
					$h,
					'select',
					'header_menu',
					'Menu',
					array(
						'instructions'  => __( 'Choose a menu from Appearance → Menus. Sub-items become the dropdowns.', 'ssl' ),
						'choices'       => array(), // filled with the site's menus by the headless-helper plugin
						'allow_null'    => 1,
						'ui'            => 0,
						'return_format' => 'value',
					)
				),
				ssl_hc_button( $h, 'header_contact_button', 'Contact button (black, inside the menu bar)', 'Contact expert' ),
				ssl_hc_button( $h, 'header_quote_button', 'Get in touch button (blue)', 'Get a quote' ),
			),
			$on_theme_options,
			0
		)
	);

	/* --- Theme Options → Footer --- */
	$f = 'footer';
	acf_add_local_field_group(
		ssl_hc_group(
			'ssl_footer',
			'Footer',
			array(
				ssl_hc_title( $f, 'footer_cta_heading', 'Call to action heading' ),
				ssl_hc_textarea( $f, 'footer_cta_text', 'Call to action text' ),
				ssl_hc_button( $f, 'footer_cta_secondary', 'Call to action: black button', 'Contact a specialist' ),
				ssl_hc_button( $f, 'footer_cta_primary', 'Call to action: blue button', 'Get a quote' ),
				ssl_hc_image( $f, 'footer_background', 'Background photo' ),

				ssl_hc_text( $f, 'footer_note', 'Note above the phone number', 'e.g. "Call the port agency 24/7 on +46 703 26 50 61."' ),
				ssl_hc_text( $f, 'footer_phone', 'Phone number' ),
				ssl_hc_button( $f, 'footer_contacts_button', 'Contacts button', 'All contacts & offices' ),

				ssl_hc_repeater(
					$f,
					'footer_columns',
					'Menu columns',
					array(
						ssl_hc_text( "{$f}_footer_columns", 'heading', 'Heading', 'e.g. "Our solutions".' ),
						ssl_hc_repeater(
							"{$f}_footer_columns",
							'links',
							'Links',
							array( ssl_hc_link( "{$f}_footer_columns_links", 'link', 'Link' ) ),
							'Add link',
							'table'
						),
						ssl_hc_link( "{$f}_footer_columns", 'more_link', 'Arrow link at the bottom (optional)', 'e.g. "All solutions".' ),
					),
					'Add column'
				),

				ssl_hc_text( $f, 'head_office_title', 'Head office heading' ),
				ssl_hc_textarea( $f, 'head_office_address', 'Head office address' ),

				ssl_hc_text( $f, 'social_title', 'Social links heading', 'e.g. "Follow us on".' ),
				ssl_hc_repeater(
					$f,
					'social_links',
					'Social links',
					array(
						ssl_hc_text( "{$f}_social_links", 'title', 'Title', 'e.g. "LinkedIn" (used as the label; shown when there is no icon).' ),
						ssl_hc_image( "{$f}_social_links", 'icon', 'Icon', 'SVG or PNG, about 24 × 24.' ),
						ssl_hc_field( "{$f}_social_links", 'url', 'url', 'URL' ),
					),
					'Add social link',
					'table'
				),

				ssl_hc_image( $f, 'footer_wordmark', 'Large wordmark above the bottom bar', 'Transparent PNG or SVG, about 1400 × 240 (the faded "scandinavian" logo in the design).' ),
				ssl_hc_text( $f, 'copyright', 'Copyright line' ),
				ssl_hc_repeater(
					$f,
					'legal_links',
					'Legal links',
					array(
						ssl_hc_text( "{$f}_legal_links", 'title', 'Title', 'e.g. "Privacy Policy".' ),
						ssl_hc_link( "{$f}_legal_links", 'link', 'Link' ),
					),
					'Add legal link',
					'table'
				),
			),
			$on_theme_options,
			10
		)
	);
}
add_action( 'acf/init', 'ssl_hc_register_field_groups' );

/* ======================================================================
 * 5. Options page
 * ==================================================================== */

function ssl_hc_register_options_page() {
	if ( ! function_exists( 'acf_add_options_page' ) ) {
		return;
	}
	acf_add_options_page(
		array(
			'page_title' => __( 'Theme Options', 'ssl' ),
			'menu_title' => __( 'Theme Options', 'ssl' ),
			'menu_slug'  => 'theme-options',
			'capability' => 'edit_theme_options',
			'icon_url'   => 'dashicons-admin-settings',
			'position'   => 59,
			'redirect'   => false,
		)
	);
}
add_action( 'acf/init', 'ssl_hc_register_options_page' );
