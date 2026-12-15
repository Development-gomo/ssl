/**
 * Helpers for ACF values (server- and client-safe, no data fetching).
 */

/** ACF Repeater / Relationship value → array (ACF returns false/"" when empty). */
export function rows(value) {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

/** ACF Image field (array return format) or { url, alt, width, height } → image or null. */
export function toImage(field) {
  if (!field) return null;
  if (typeof field === "string") return { url: field, alt: "", width: 1600, height: 900 };
  if (!field.url) return null;
  return { url: field.url, alt: field.alt || "", width: field.width || 1600, height: field.height || 900 };
}

/** ACF Link field ({url,title,target}) or href string → anchor props, or null. */
export function linkProps(link) {
  if (!link) return null;
  const url = typeof link === "string" ? link : link.url;
  if (!url) return null;
  const target = typeof link === "object" && link.target ? link.target : undefined;
  return { href: url, target, rel: target === "_blank" ? "noopener noreferrer" : undefined };
}

export function linkTitle(link, fallback = "") {
  return (link && typeof link === "object" && link.title) || fallback;
}

/** Relationship field (Post ID or Post Object return format) → numeric IDs. */
export function relationIds(value) {
  return rows(value)
    .map((v) => Number(typeof v === "object" ? (v.ID ?? v.id) : v))
    .filter(Boolean);
}

export function isExternal(href = "") {
  return /^(https?:)?\/\//.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");
}

/* ------------------------------------------------------------------ */
/* Site Settings menus → the WP menu shape { id, title, url, target, children, classes } */
/* ------------------------------------------------------------------ */

function linkItem(link, id, extra = {}) {
  if (!link?.url) return null;
  return { id, title: link.title || link.url, url: link.url, target: link.target || "", children: [], ...extra };
}

/** Theme Options button group { title, link } → ACF-Link shape; the text field wins over the link's own text. */
export function buttonLink(group) {
  const url = group?.link?.url;
  if (!url) return null;
  return { url, title: group.title || group.link.title || "", target: group.link.target || "" };
}

/** header_menu: the plugin replaces the chosen menu ID with its items (WP menu shape). */
export function headerMenuFromOptions(value) {
  return Array.isArray(value) ? value : [];
}

/** footer_columns repeater: heading + links (repeater of link) + optional more_link (arrow link). */
export function footerColumnsFromOptions(rowsValue) {
  return rows(rowsValue)
    .map((col, i) => ({
      id: `f${i}`,
      title: col.heading || "",
      url: "#",
      children: [
        ...rows(col.links).map((l, j) => linkItem(l.link, `f${i}-${j}`)),
        linkItem(col.more_link, `f${i}-more`, { classes: ["is-cta"] }),
      ].filter(Boolean),
    }))
    .filter((col) => col.title || col.children.length);
}

/** legal_links repeater: title + link. */
export function linksFromOptions(rowsValue) {
  return rows(rowsValue)
    .map((row, i) => linkItem(row.link ? { ...row.link, title: row.title || row.link.title } : null, `l${i}`))
    .filter(Boolean);
}

/** social_links repeater: title + icon + url. */
export function socialLinksFromOptions(rowsValue) {
  return rows(rowsValue)
    .filter((row) => row.url)
    .map((row, i) => ({ id: `s${i}`, title: row.title || "", url: row.url, icon: toImage(row.icon) }));
}
