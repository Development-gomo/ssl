/** WordPress base URL without trailing slash, e.g. https://gomostaging.com/ssl */
export const WP_URL = (process.env.WORDPRESS_URL || "").replace(/\/+$/, "");
export const WP_API = `${WP_URL}/wp-json`;
