<?php
/**
 * Plugin Name:       Headless Helper
 * Description:       Connects WordPress (WPML, Contact Form 7, Yoast) to a Next.js frontend: languages/site/menu/form REST endpoints, translation links, CORS, on-demand revalidation and frontend redirects.
 * Version:           2.4.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * Text Domain:       headless-helper
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Application Passwords behind servers that strip the Authorization header (seen on the
 * staging nginx): accept the same "Basic base64(user:app-password)" value from
 * REDIRECT_HTTP_AUTHORIZATION or the custom X-Headless-Auth header and hand it to WordPress
 * core, which then validates it as a normal Application Password. HTTPS only.
 */
if ( empty( $_SERVER['PHP_AUTH_USER'] ) && ( is_ssl() || ( isset( $_SERVER['HTTP_X_FORWARDED_PROTO'] ) && 'https' === strtolower( $_SERVER['HTTP_X_FORWARDED_PROTO'] ) ) ) ) {
	$headless_auth = '';
	foreach ( array( 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_HEADLESS_AUTH' ) as $headless_key ) {
		if ( ! empty( $_SERVER[ $headless_key ] ) ) {
			$headless_auth = (string) $_SERVER[ $headless_key ];
			break;
		}
	}
	$GLOBALS['headless_auth_seen'] = '' !== $headless_auth;
	if ( 0 === stripos( $headless_auth, 'basic ' ) ) {
		$headless_decoded = base64_decode( substr( $headless_auth, 6 ), true );
		if ( $headless_decoded && false !== strpos( $headless_decoded, ':' ) ) {
			list( $_SERVER['PHP_AUTH_USER'], $_SERVER['PHP_AUTH_PW'] ) = explode( ':', $headless_decoded, 2 );
			$GLOBALS['headless_auth_parsed'] = true;
		}
	}
	unset( $headless_auth, $headless_key, $headless_decoded );
}

/**
 * WPML (and other plugins) ask for the current user before REST_REQUEST is defined. WordPress
 * then skips Application Passwords ("not an API request") and caches "no user". Requests to the
 * REST URL prefix are API requests, so say so up front.
 */
add_filter(
	'application_password_is_api_request',
	function ( $is_api_request ) {
		if ( $is_api_request ) {
			return true;
		}
		$prefix = function_exists( 'rest_get_url_prefix' ) ? rest_get_url_prefix() : 'wp-json';
		$uri    = isset( $_SERVER['REQUEST_URI'] ) ? (string) $_SERVER['REQUEST_URI'] : '';
		return false !== strpos( $uri, '/' . $prefix . '/' ) || isset( $_GET['rest_route'] );
	}
);

final class Headless_Helper {

	const VERSION   = '2.4.0';
	const OPTION    = 'headless_helper_settings';
	const REST_NS   = 'headless/v1';

	/** Every tag the Next.js /api/revalidate route understands. */
	const ALL_TAGS = array( 'posts', 'pages', 'categories', 'menus', 'site', 'languages', 'forms' );

	/** ACF select fields (Theme Options) that hold a nav menu ID. */
	const MENU_SELECT_FIELDS = array( 'header_menu' );

	/** Tags queued during this request; sent once on shutdown. */
	private $pending_tags = array();

	public static function init() {
		static $instance = null;
		if ( null === $instance ) {
			$instance = new self();
		}
		return $instance;
	}

	private function __construct() {
		// Admin.
		add_action( 'admin_menu', array( $this, 'add_settings_page' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_post_headless_helper_refresh', array( $this, 'handle_manual_refresh' ) );
		add_action( 'admin_notices', array( $this, 'admin_notices' ) );

		// REST API.
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		add_action( 'rest_api_init', array( $this, 'register_fields' ) );
		add_action( 'rest_api_init', array( $this, 'add_cors_headers' ), 15 );

		// Theme → frontend redirect + "View" links point at the frontend.
		add_action( 'template_redirect', array( $this, 'redirect_to_frontend' ) );

		// Menu locations (also for block themes).
		add_action( 'after_setup_theme', array( $this, 'register_menu_locations' ) );

		// Revalidation triggers.
		add_action( 'transition_post_status', array( $this, 'on_post_status_change' ), 10, 3 );
		add_action( 'post_updated', array( $this, 'on_post_updated' ), 10, 1 );
		add_action( 'before_delete_post', array( $this, 'on_post_updated' ), 10, 1 );
		add_action( 'created_term', array( $this, 'on_term_change' ), 10, 3 );
		add_action( 'edited_term', array( $this, 'on_term_change' ), 10, 3 );
		add_action( 'delete_term', array( $this, 'on_term_change' ), 10, 3 );
		add_action( 'wp_update_nav_menu', array( $this, 'on_menu_change' ) );
		add_action( 'update_option_blogname', array( $this, 'on_site_change' ) );
		add_action( 'update_option_blogdescription', array( $this, 'on_site_change' ) );
		add_action( 'update_option_page_on_front', array( $this, 'on_site_change' ) );
		add_action( 'update_option_theme_mods_' . get_option( 'stylesheet' ), array( $this, 'on_menu_change' ) );
		// WPML: languages / settings / string translations changed.
		add_action( 'update_option_icl_sitepress_settings', array( $this, 'on_all_change' ) );
		add_action( 'wpml_st_add_string_translation', array( $this, 'on_site_change' ) );
		// Contact Form 7: a form was saved (its HTML is embedded in pages/posts).
		add_action( 'wpcf7_after_save', array( $this, 'on_form_change' ) );
		// ACF options pages (Site Settings) feed the header/footer → "site" tag.
		add_action( 'acf/save_post', array( $this, 'on_acf_save' ), 20 );
		// ACF has no menu field: fill the "Menu" select fields with the site's menus.
		foreach ( self::MENU_SELECT_FIELDS as $name ) {
			add_filter( "acf/load_field/name={$name}", array( $this, 'acf_menu_choices' ) );
		}
		// Our own settings were saved.
		add_action( 'update_option_' . self::OPTION, array( $this, 'on_all_change' ) );

		add_action( 'shutdown', array( $this, 'flush_revalidation' ) );
	}

	/* ================================================================== */
	/* Settings                                                            */
	/* ================================================================== */

	public static function get( $key, $default = '' ) {
		$constants = array(
			'frontend_url'      => 'HEADLESS_FRONTEND_URL',
			'revalidate_secret' => 'HEADLESS_REVALIDATE_SECRET',
		);
		if ( isset( $constants[ $key ] ) && defined( $constants[ $key ] ) ) {
			return constant( $constants[ $key ] );
		}
		$options = get_option( self::OPTION, array() );
		return isset( $options[ $key ] ) && '' !== $options[ $key ] ? $options[ $key ] : $default;
	}

	private function frontend_url() {
		return untrailingslashit( self::get( 'frontend_url' ) );
	}

	public function add_settings_page() {
		add_options_page( 'Headless', 'Headless', 'manage_options', 'headless-helper', array( $this, 'render_settings_page' ) );
	}

	public function register_settings() {
		register_setting(
			'headless_helper',
			self::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( $this, 'sanitize_settings' ),
			)
		);
	}

	public function sanitize_settings( $input ) {
		return array(
			'frontend_url'      => esc_url_raw( $input['frontend_url'] ?? '' ),
			'revalidate_secret' => sanitize_text_field( $input['revalidate_secret'] ?? '' ),
			'redirect_frontend' => ! empty( $input['redirect_frontend'] ) ? 1 : 0,
		);
	}

	public function render_settings_page() {
		$options   = get_option( self::OPTION, array() );
		$languages = $this->get_language_list();
		?>
		<div class="wrap">
			<h1>Headless settings</h1>
			<p>Connects this WordPress site to the Next.js frontend.</p>

			<form method="post" action="options.php">
				<?php settings_fields( 'headless_helper' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="hh-frontend">Frontend URL</label></th>
						<td>
							<input id="hh-frontend" type="url" class="regular-text" placeholder="https://www.example.com"
								name="<?php echo esc_attr( self::OPTION ); ?>[frontend_url]"
								value="<?php echo esc_attr( $options['frontend_url'] ?? '' ); ?>"
								<?php disabled( defined( 'HEADLESS_FRONTEND_URL' ) ); ?> />
							<?php if ( defined( 'HEADLESS_FRONTEND_URL' ) ) : ?>
								<p class="description">Set in wp-config.php: <code><?php echo esc_html( HEADLESS_FRONTEND_URL ); ?></code></p>
							<?php else : ?>
								<p class="description">Must be reachable from this server for instant updates (not <code>localhost</code> on your PC).</p>
							<?php endif; ?>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="hh-secret">Revalidate secret</label></th>
						<td>
							<input id="hh-secret" type="password" class="regular-text" autocomplete="off"
								name="<?php echo esc_attr( self::OPTION ); ?>[revalidate_secret]"
								value="<?php echo esc_attr( $options['revalidate_secret'] ?? '' ); ?>"
								<?php disabled( defined( 'HEADLESS_REVALIDATE_SECRET' ) ); ?> />
							<?php if ( defined( 'HEADLESS_REVALIDATE_SECRET' ) ) : ?>
								<p class="description">Set in wp-config.php (<code>HEADLESS_REVALIDATE_SECRET</code>).</p>
							<?php else : ?>
								<p class="description">Must match <code>REVALIDATE_SECRET</code> in the frontend's environment.</p>
							<?php endif; ?>
						</td>
					</tr>
					<tr>
						<th scope="row">Redirect theme</th>
						<td>
							<label>
								<input type="checkbox" value="1"
									name="<?php echo esc_attr( self::OPTION ); ?>[redirect_frontend]"
									<?php checked( ! empty( $options['redirect_frontend'] ) ); ?> />
								Send visitors of the WordPress theme to the frontend (admin, REST API, login and previews keep working)
							</label>
						</td>
					</tr>
				</table>
				<?php submit_button(); ?>
			</form>

			<hr />
			<h2>Languages</h2>
			<p>Managed in <strong>WPML → Languages</strong>. The frontend picks up changes automatically
				(within ~5 minutes, or immediately with “Refresh frontend now”).</p>
			<table class="widefat striped" style="max-width:720px">
				<thead><tr><th>Language</th><th>WPML code</th><th>Frontend URL</th><th>Default</th></tr></thead>
				<tbody>
				<?php foreach ( $languages['languages'] as $lang ) : ?>
					<tr>
						<td><?php echo esc_html( $lang['native_name'] ); ?></td>
						<td><code><?php echo esc_html( $lang['code'] ); ?></code></td>
						<td><code><?php echo esc_html( $lang['default'] ? '/' : '/' . $lang['slug'] . '/' ); ?></code></td>
						<td><?php echo $lang['default'] ? '✔' : ''; ?></td>
					</tr>
				<?php endforeach; ?>
				</tbody>
			</table>

			<hr />
			<h2>Refresh frontend</h2>
			<p>Clears every cached page on the frontend (use after changing languages, menus or string translations).</p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="headless_helper_refresh" />
				<?php wp_nonce_field( 'headless_helper_refresh' ); ?>
				<?php submit_button( 'Refresh frontend now', 'secondary', 'submit', false ); ?>
			</form>
		</div>
		<?php
	}

	public function handle_manual_refresh() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'headless_helper_refresh' );

		$result = $this->send_revalidation( self::ALL_TAGS, true );
		$status = is_wp_error( $result ) ? 'error' : 'ok';
		$this->pending_tags = array();

		wp_safe_redirect( add_query_arg( 'hh_refresh', $status, admin_url( 'options-general.php?page=headless-helper' ) ) );
		exit;
	}

	public function admin_notices() {
		if ( empty( $_GET['hh_refresh'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$ok = 'ok' === $_GET['hh_refresh']; // phpcs:ignore WordPress.Security.NonceVerification
		printf(
			'<div class="notice notice-%s is-dismissible"><p>%s</p></div>',
			$ok ? 'success' : 'error',
			$ok ? 'Frontend cache cleared.' : 'Could not reach the frontend. Check the Frontend URL and secret.'
		);
	}

	/* ================================================================== */
	/* Languages (WPML)                                                    */
	/* ================================================================== */

	private function has_wpml() {
		return defined( 'ICL_SITEPRESS_VERSION' );
	}

	/**
	 * Active languages in a frontend-friendly shape:
	 * { default: "sv", languages: [{ code, slug, locale, hreflang, native_name, english_name, default }] }
	 */
	private function get_language_list() {
		$locale = get_locale();

		if ( ! $this->has_wpml() ) {
			$code = strtolower( substr( $locale, 0, 2 ) );
			return array(
				'default'   => $code,
				'languages' => array(
					array(
						'code'         => $code,
						'slug'         => $code,
						'locale'       => $locale,
						'hreflang'     => str_replace( '_', '-', $locale ),
						'native_name'  => $code,
						'english_name' => $code,
						'default'      => true,
					),
				),
			);
		}

		$default = apply_filters( 'wpml_default_language', null );
		$active  = apply_filters( 'wpml_active_languages', null, array( 'skip_missing' => 0 ) );
		$home    = untrailingslashit( (string) wp_parse_url( get_option( 'home' ), PHP_URL_PATH ) );
		$list    = array();

		foreach ( (array) $active as $code => $lang ) {
			// URL folder WPML uses for this language, e.g. "en" for /en/.
			$lang_home = apply_filters( 'wpml_permalink', trailingslashit( get_option( 'home' ) ), $code, true );
			$path      = trim( (string) wp_parse_url( $lang_home, PHP_URL_PATH ), '/' );
			if ( $home ) {
				$path = trim( preg_replace( '#^' . preg_quote( trim( $home, '/' ), '#' ) . '#', '', $path ), '/' );
			}
			$slug = ( '' === $path || false !== strpos( $path, '/' ) ) ? $code : $path;

			$wp_locale = ! empty( $lang['default_locale'] ) ? $lang['default_locale'] : $code;
			$tag       = ! empty( $lang['tag'] ) ? $lang['tag'] : str_replace( '_', '-', $wp_locale );

			$entry = array(
				'code'         => $code,
				'slug'         => sanitize_title( $slug ),
				'locale'       => $wp_locale,
				'hreflang'     => $tag,
				'native_name'  => $lang['native_name'] ?? $code,
				'english_name' => $lang['translated_name'] ?? $code,
				'default'      => $code === $default,
			);

			if ( $entry['default'] ) {
				array_unshift( $list, $entry );
			} else {
				$list[] = $entry;
			}
		}

		return array(
			'default'   => $default,
			'languages' => $list,
		);
	}

	/** Run $callback with WPML switched to $lang, then switch back. */
	private function in_language( $lang, callable $callback ) {
		if ( ! $this->has_wpml() || ! $lang ) {
			return $callback();
		}
		$previous = apply_filters( 'wpml_current_language', null );
		do_action( 'wpml_switch_language', $lang );
		try {
			return $callback();
		} finally {
			do_action( 'wpml_switch_language', $previous );
		}
	}

	private function translate_id( $id, $type, $lang ) {
		if ( ! $this->has_wpml() || ! $id || ! $lang ) {
			return $id;
		}
		return (int) apply_filters( 'wpml_object_id', $id, $type, true, $lang );
	}

	/* ================================================================== */
	/* REST routes                                                         */
	/* ================================================================== */

	public function register_routes() {
		$public = array(
			'methods'             => 'GET',
			'permission_callback' => '__return_true',
		);
		$lang_arg = array(
			'lang' => array(
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_key',
			),
		);

		register_rest_route( self::REST_NS, '/languages', $public + array( 'callback' => array( $this, 'rest_languages' ) ) );
		register_rest_route( self::REST_NS, '/site', $public + array( 'callback' => array( $this, 'rest_site' ), 'args' => $lang_arg ) );
		register_rest_route( self::REST_NS, '/menu/(?P<location>[a-z0-9_-]+)', $public + array( 'callback' => array( $this, 'rest_menu' ), 'args' => $lang_arg ) );
		register_rest_route( self::REST_NS, '/form/(?P<id>[a-zA-Z0-9]+)', $public + array( 'callback' => array( $this, 'rest_form' ), 'args' => $lang_arg ) );
		register_rest_route( self::REST_NS, '/options', $public + array( 'callback' => array( $this, 'rest_options' ), 'args' => $lang_arg ) );
		register_rest_route(
			self::REST_NS,
			'/options',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_update_options' ),
				'permission_callback' => function () {
					return current_user_can( 'edit_theme_options' );
				},
				'args'                => $lang_arg,
			)
		);
	}

	/**
	 * GET /headless/v1/options?lang=en — ACF options page fields ("Theme Options"),
	 * formatted (images as arrays, links as {url,title,target}). Empty without ACF Pro.
	 * `header_menu` (a menu ID) is replaced by that menu's items in the requested language.
	 */
	public function rest_options( WP_REST_Request $request ) {
		$lang = $request['lang'];
		if ( ! function_exists( 'get_fields' ) ) {
			return rest_ensure_response( new stdClass() );
		}

		return rest_ensure_response(
			$this->in_language(
				$lang,
				function () use ( $lang ) {
					$fields = get_fields( 'option' );
					if ( ! $fields ) {
						return new stdClass();
					}
					foreach ( self::MENU_SELECT_FIELDS as $name ) {
						if ( isset( $fields[ $name ] ) ) {
							$id              = (int) $fields[ $name ];
							$fields[ $name ] = $id ? $this->menu_tree( $this->translate_id( $id, 'nav_menu', $lang ) ) : array();
						}
					}
					return $fields;
				}
			)
		);
	}

	/**
	 * POST /headless/v1/options?lang=sv — admin only (edit_theme_options).
	 * Body: { "fields": { "<field name>": <value>, ... } } — saved with ACF update_field()
	 * on the Theme Options page (images = attachment IDs, links = {title,url,target},
	 * repeaters/groups = arrays keyed by sub-field name). Used by wordpress/seed/seed-demo.mjs.
	 */
	public function rest_update_options( WP_REST_Request $request ) {
		if ( ! function_exists( 'update_field' ) ) {
			return new WP_Error( 'acf_missing', 'ACF Pro is not active.', array( 'status' => 500 ) );
		}
		$params = $request->get_json_params();
		$fields = isset( $params['fields'] ) && is_array( $params['fields'] ) ? $params['fields'] : array();
		$lang   = $request['lang'];

		$result = $this->in_language(
			$lang,
			function () use ( $fields ) {
				$saved = array();
				foreach ( $fields as $name => $value ) {
					$saved[ sanitize_key( $name ) ] = (bool) update_field( sanitize_key( $name ), $value, 'option' );
				}
				return $saved;
			}
		);
		$this->queue( array( 'site' ) );
		return rest_ensure_response( array( 'saved' => $result ) );
	}

	/** GET /headless/v1/languages */
	public function rest_languages() {
		return rest_ensure_response( $this->get_language_list() );
	}

	/** GET /headless/v1/site?lang=en — translated name/description + front page. */
	public function rest_site( WP_REST_Request $request ) {
		$lang = $request['lang'];

		return rest_ensure_response(
			$this->in_language(
				$lang,
				function () use ( $lang ) {
					$front = 'page' === get_option( 'show_on_front' ) ? (int) get_option( 'page_on_front' ) : 0;
					$posts = 'page' === get_option( 'show_on_front' ) ? (int) get_option( 'page_for_posts' ) : 0;

					return array(
						'name'          => html_entity_decode( get_bloginfo( 'name' ), ENT_QUOTES ),
						'description'   => html_entity_decode( get_bloginfo( 'description' ), ENT_QUOTES ),
						'language'      => $lang ? $lang : apply_filters( 'wpml_current_language', null ),
						'front_page_id' => $this->translate_id( $front, 'page', $lang ),
						'posts_page_id' => $this->translate_id( $posts, 'page', $lang ),
						'plugin_version' => self::VERSION,
						// Booleans + user ID only (never the credentials), and only when a login header was sent.
						'auth_check'     => empty( $GLOBALS['headless_auth_seen'] ) ? null : array(
							'header_seen' => true,
							'parsed'      => ! empty( $GLOBALS['headless_auth_parsed'] ),
							'ssl'         => is_ssl(),
							'app_passwords_available' => function_exists( 'wp_is_application_passwords_available' ) && wp_is_application_passwords_available(),
							'user_id'     => get_current_user_id(),
						),
					);
				}
			)
		);
	}

	public function register_menu_locations() {
		register_nav_menus(
			array(
				'primary' => __( 'Primary (Headless)', 'headless-helper' ),
				'footer'  => __( 'Footer (Headless)', 'headless-helper' ),
				'legal'   => __( 'Footer legal links (Headless)', 'headless-helper' ),
			)
		);
	}

	/** Nested items of a nav menu: { id, title, url, target, classes, children }. */
	private function menu_tree( $menu_id ) {
		$items = $menu_id ? wp_get_nav_menu_items( $menu_id ) : array();
		if ( ! $items ) {
			return array();
		}

		$by_id = array();
		foreach ( $items as $item ) {
			// Skip WPML's "language switcher in menu" items – the frontend has its own switcher.
			if ( ! is_numeric( $item->ID ) || in_array( 'wpml-ls-item', (array) $item->classes, true ) ) {
				continue;
			}
			$by_id[ $item->ID ] = array(
				'id'       => $item->ID,
				'title'    => html_entity_decode( $item->title, ENT_QUOTES ),
				'url'      => $this->to_frontend_path( $item->url ),
				'target'   => $item->target,
				'classes'  => array_values( array_filter( (array) $item->classes ) ),
				'parent'   => (int) $item->menu_item_parent,
				'children' => array(),
			);
		}

		$tree = array();
		foreach ( $by_id as $id => &$node ) {
			if ( $node['parent'] && isset( $by_id[ $node['parent'] ] ) ) {
				$by_id[ $node['parent'] ]['children'][] = &$node;
			} else {
				$tree[] = &$node;
			}
		}
		unset( $node );

		return $tree;
	}

	/** GET /headless/v1/menu/primary?lang=en — menu tree in the requested language. */
	public function rest_menu( WP_REST_Request $request ) {
		$location = $request['location'];
		$lang     = $request['lang'];

		return rest_ensure_response(
			$this->in_language(
				$lang,
				function () use ( $location, $lang ) {
					$locations = get_nav_menu_locations();
					if ( empty( $locations[ $location ] ) ) {
						return array();
					}

					return $this->menu_tree( $this->translate_id( $locations[ $location ], 'nav_menu', $lang ) );
				}
			)
		);
	}

	/**
	 * GET /headless/v1/form/{id}?lang=en — Contact Form 7 form HTML.
	 * {id} = numeric post ID or the hash from [contact-form-7 id="abc1234"].
	 */
	public function rest_form( WP_REST_Request $request ) {
		if ( ! function_exists( 'wpcf7_contact_form' ) ) {
			return new WP_Error( 'cf7_missing', 'Contact Form 7 is not active.', array( 'status' => 404 ) );
		}

		$id   = (string) $request['id'];
		$lang = $request['lang'];
		$form = null;

		if ( ctype_digit( $id ) ) {
			$form = wpcf7_contact_form( (int) $id );
		} elseif ( function_exists( 'wpcf7_get_contact_form_by_hash' ) ) {
			$form = wpcf7_get_contact_form_by_hash( $id );
		}
		if ( ! $form ) {
			return new WP_Error( 'form_not_found', 'Contact form not found.', array( 'status' => 404 ) );
		}

		return rest_ensure_response(
			$this->in_language(
				$lang,
				function () use ( $form, $lang ) {
					// Use the WPML translation of the form when one exists.
					$translated = $this->translate_id( $form->id(), 'wpcf7_contact_form', $lang );
					if ( $translated && $translated !== $form->id() ) {
						$form = wpcf7_contact_form( $translated ) ?: $form;
					}

					return array(
						'id'    => $form->id(),
						'hash'  => method_exists( $form, 'hash' ) ? $form->hash() : '',
						'title' => $form->title(),
						'html'  => $form->form_html(),
					);
				}
			)
		);
	}

	/* ================================================================== */
	/* REST fields: language + translations on every public post type      */
	/* ================================================================== */

	public function register_fields() {
		$types = array_values( get_post_types( array( 'show_in_rest' => true, 'public' => true ) ) );

		register_rest_field(
			$types,
			'language',
			array(
				'get_callback' => function ( $object ) {
					if ( ! $this->has_wpml() ) {
						return null;
					}
					$details = apply_filters( 'wpml_post_language_details', null, $object['id'] );
					return is_array( $details ) ? $details['language_code'] : null;
				},
				'schema'       => array( 'type' => array( 'string', 'null' ), 'context' => array( 'view', 'edit' ) ),
			)
		);

		register_rest_field(
			$types,
			'translations',
			array(
				'get_callback' => array( $this, 'get_translations_field' ),
				'schema'       => array( 'type' => 'array', 'context' => array( 'view', 'edit' ) ),
			)
		);
	}

	/** [{ lang, id, slug, link }] for every published translation (including itself). */
	public function get_translations_field( $object ) {
		if ( ! $this->has_wpml() ) {
			return array();
		}

		$element_type = 'post_' . $object['type'];
		$trid         = apply_filters( 'wpml_element_trid', null, $object['id'], $element_type );
		if ( ! $trid ) {
			return array();
		}

		$translations = apply_filters( 'wpml_get_element_translations', null, $trid, $element_type );
		$out          = array();

		foreach ( (array) $translations as $code => $translation ) {
			$id = (int) $translation->element_id;
			if ( ! $id || 'publish' !== get_post_status( $id ) ) {
				continue;
			}
			$out[] = array(
				'lang' => $code,
				'id'   => $id,
				'slug' => get_post_field( 'post_name', $id ),
				'link' => apply_filters( 'wpml_permalink', get_permalink( $id ), $code, true ),
			);
		}

		return $out;
	}

	/* ================================================================== */
	/* Helpers                                                             */
	/* ================================================================== */

	/** Internal WordPress URLs → relative frontend paths; external links untouched. */
	private function to_frontend_path( $url ) {
		$home = untrailingslashit( get_option( 'home' ) );
		if ( 0 === strpos( $url, $home ) ) {
			$path = substr( $url, strlen( $home ) );
			return '' === $path ? '/' : $path;
		}
		return $url;
	}

	/* ================================================================== */
	/* CORS                                                                */
	/* ================================================================== */

	public function add_cors_headers() {
		$frontend = $this->frontend_url();
		if ( ! $frontend ) {
			return;
		}

		remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );
		add_filter(
			'rest_pre_serve_request',
			function ( $value ) use ( $frontend ) {
				$origin  = get_http_origin();
				$allowed = array( $frontend, 'http://localhost:3000' );
				if ( $origin && in_array( untrailingslashit( $origin ), $allowed, true ) ) {
					header( 'Access-Control-Allow-Origin: ' . esc_url_raw( $origin ) );
					header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS' );
					header( 'Access-Control-Allow-Credentials: true' );
					header( 'Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce' );
					header( 'Access-Control-Expose-Headers: X-WP-Total, X-WP-TotalPages, Link' );
					header( 'Vary: Origin', false );
				}
				return $value;
			}
		);
	}

	/* ================================================================== */
	/* Redirect the theme                                                  */
	/* ================================================================== */

	public function redirect_to_frontend() {
		$frontend = $this->frontend_url();
		if ( ! $frontend || ! self::get( 'redirect_frontend' ) ) {
			return;
		}
		if ( is_admin() || is_preview() || wp_doing_ajax() || wp_doing_cron() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
			return;
		}

		$path      = isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '/'; // phpcs:ignore
		$home_path = (string) wp_parse_url( get_option( 'home' ), PHP_URL_PATH );
		if ( $home_path && 0 === strpos( $path, $home_path ) ) {
			$path = substr( $path, strlen( $home_path ) );
		}

		wp_redirect( $frontend . '/' . ltrim( $path, '/' ), 301 ); // phpcs:ignore WordPress.Security.SafeRedirect
		exit;
	}

	/* ================================================================== */
	/* On-demand revalidation                                              */
	/* ================================================================== */

	private function queue( $tags ) {
		$this->pending_tags = array_values( array_unique( array_merge( $this->pending_tags, (array) $tags ) ) );
	}

	private function tags_for_post_type( $post_type ) {
		switch ( $post_type ) {
			case 'post':
				return array( 'posts' );
			case 'page':
				return array( 'pages', 'menus', 'site' );
			case 'nav_menu_item':
				return array( 'menus' );
			case 'wpcf7_contact_form':
				return array( 'forms', 'pages', 'posts' );
			default:
				// Custom post types: refresh pages + posts listings.
				return array( 'posts', 'pages' );
		}
	}

	public function on_post_status_change( $new_status, $old_status, $post ) {
		if ( 'publish' === $new_status || 'publish' === $old_status ) {
			$this->queue( $this->tags_for_post_type( $post->post_type ) );
		}
	}

	public function on_post_updated( $post_id ) {
		if ( wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
			return;
		}
		$post = get_post( $post_id );
		if ( $post && ( 'publish' === $post->post_status || 'wpcf7_contact_form' === $post->post_type ) ) {
			$this->queue( $this->tags_for_post_type( $post->post_type ) );
		}
	}

	public function on_term_change( $term_id, $tt_id, $taxonomy ) {
		if ( 'nav_menu' === $taxonomy ) {
			$this->queue( array( 'menus' ) );
		} elseif ( in_array( $taxonomy, array( 'category', 'post_tag' ), true ) ) {
			$this->queue( array( 'categories', 'posts' ) );
		}
	}

	public function on_menu_change() {
		$this->queue( array( 'menus' ) );
	}

	/** Choices for a menu select field: every menu under Appearance → Menus. */
	public function acf_menu_choices( $field ) {
		$field['choices'] = array();
		foreach ( wp_get_nav_menus() as $menu ) {
			$field['choices'][ $menu->term_id ] = $menu->name;
		}
		return $field;
	}

	public function on_acf_save( $post_id ) {
		if ( is_string( $post_id ) && 0 === strpos( $post_id, 'option' ) ) {
			$this->queue( array( 'site' ) );
		}
	}

	public function on_site_change() {
		$this->queue( array( 'site' ) );
	}

	public function on_form_change() {
		$this->queue( array( 'forms', 'pages', 'posts' ) );
	}

	public function on_all_change() {
		$this->queue( self::ALL_TAGS );
	}

	/**
	 * POST the tags to {frontend}/api/revalidate.
	 *
	 * @return array|WP_Error|null
	 */
	private function send_revalidation( array $tags, $blocking = false ) {
		$frontend = $this->frontend_url();
		$secret   = self::get( 'revalidate_secret' );
		if ( ! $frontend || ! $secret || ! $tags ) {
			return new WP_Error( 'not_configured', 'Frontend URL or secret missing.' );
		}

		$response = wp_remote_post(
			$frontend . '/api/revalidate',
			array(
				'timeout'  => $blocking ? 10 : 5,
				'blocking' => $blocking,
				'headers'  => array(
					'Content-Type'        => 'application/json',
					'x-revalidate-secret' => $secret,
				),
				'body'     => wp_json_encode( array( 'tags' => array_values( $tags ) ) ),
			)
		);

		if ( $blocking && ! is_wp_error( $response ) && 200 !== wp_remote_retrieve_response_code( $response ) ) {
			$response = new WP_Error( 'bad_status', 'HTTP ' . wp_remote_retrieve_response_code( $response ) );
		}
		if ( is_wp_error( $response ) && defined( 'WP_DEBUG_LOG' ) && WP_DEBUG_LOG ) {
			error_log( '[headless-helper] Revalidation failed: ' . $response->get_error_message() ); // phpcs:ignore
		}
		return $response;
	}

	public function flush_revalidation() {
		if ( $this->pending_tags ) {
			$this->send_revalidation( $this->pending_tags );
			$this->pending_tags = array();
		}
	}
}

Headless_Helper::init();
