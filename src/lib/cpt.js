/**
 * Custom post types created in WP Admin → ACF → Post Types.
 * Keys, REST bases and builder field names must match the ACF setup (SECTIONS.md).
 *
 *   rest    → /wp-json/wp/v2/<rest>
 *   path    → frontend URL prefix of single entries (null = no single page)
 *   builder → ACF Flexible Content field rendered on the single page
 */
export const CPT = {
  case: { rest: "cases", path: "/customer-cases", builder: "page_builder_case" },
  service: { rest: "services", path: "/solutions", builder: "page_builder_service" },
  industry: { rest: "industries", path: "/industries", builder: "page_builder_industry" },
  team: { rest: "team", path: null, builder: null },
  destination: { rest: "destinations", path: "/destinations", builder: "page_builder_destination" },
};

/** Flexible Content field on regular pages. */
export const PAGE_BUILDER_FIELD = "page_builder";
