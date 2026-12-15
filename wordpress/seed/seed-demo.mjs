/**
 * Imports the Figma demo content into WordPress (staging) through the REST API:
 * media (photos + SVG icons), Services, Industries, Customer Cases, Team Members,
 * Destinations, insight posts (+ categories) and the homepage page_builder sections.
 *
 *   node wordpress/seed/seed-demo.mjs
 *
 * Credentials (an Application Password: WP Admin → Users → Profile → Application Passwords)
 * are read from frontend/.env.local:
 *   WP_SEED_USER=<wp username>
 *   WP_SEED_APP_PASSWORD=<xxxx xxxx xxxx xxxx xxxx xxxx>
 * (Separate from WORDPRESS_AUTH_*, which the frontend sends on every request.)
 * Needs headless-helper ≥ 2.3.0 when the server strips the Authorization header.
 *
 * Safe to run again: entries are matched by slug and media by file name, then updated.
 * Header/footer: creates the pages "About SSL" and "Contact", the menu "SSL main menu" and fills
 * Theme Options through headless-helper's POST /headless/v1/options (plugin ≥ 2.4.0).
 * Note: ACF rejects empty Relationship arrays over REST, so "show all" = leave the field out.
 */
import { readFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
// Source assets live in wordpress/seed/media. Photos are stored as optimised WebP
// (<name>-hq.webp, quality 90, max 2400px); icons and logos keep their original file.
const OPTIMISED = join(HERE, "media");
const optimisedName = (file) => `${file.replace(/\.[^.]+$/, "")}-hq.webp`;

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
const env = Object.fromEntries(
  readFileSync(join(ROOT, "frontend", ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()])
);
const WP = (env.WORDPRESS_URL || "").replace(/\/+$/, "");
const USER = env.WP_SEED_USER;
const PASS = env.WP_SEED_APP_PASSWORD;
if (!WP || !USER || !PASS) {
  console.error("Set WORDPRESS_URL, WP_SEED_USER and WP_SEED_APP_PASSWORD in frontend/.env.local");
  process.exit(1);
}
const AUTH = "Basic " + Buffer.from(`${USER}:${PASS}`).toString("base64");
const API = `${WP}/wp-json/wp/v2`;

/* ------------------------------------------------------------------ */
/* REST helpers                                                        */
/* ------------------------------------------------------------------ */
async function api(method, path, body, headers = {}) {
  const res = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    method,
    headers: { Authorization: AUTH, "X-Headless-Auth": AUTH, ...(body && !(body instanceof Uint8Array) ? { "Content-Type": "application/json" } : {}), ...headers },
    body: body instanceof Uint8Array ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${typeof data === "object" ? data.message || data.code : String(data).slice(0, 200)}`);
  return data;
}

const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" };
const mediaCache = new Map();

/** Uploads wordpress/seed/media/<file> once (matched by file name), returns the attachment ID. */
async function media(requested, alt = "") {
  const file = existsSync(join(OPTIMISED, optimisedName(requested))) ? optimisedName(requested) : requested;
  if (mediaCache.has(file)) return mediaCache.get(file);
  const stem = file.replace(/\.[^.]+$/, "");
  const found = await api("GET", `/media?search=${encodeURIComponent(stem)}&per_page=20&_fields=id,source_url`);
  const hit = found.find((m) => basename(new URL(m.source_url).pathname).replace(/(-\d+)?(-scaled)?\.[^.]+$/, "") === stem);
  let id = hit?.id;
  if (!id) {
    const path = join(OPTIMISED, file);
    if (!existsSync(path)) throw new Error(`missing ${path}`);
    const ext = file.split(".").pop().toLowerCase();
    const created = await api("POST", "/media", new Uint8Array(readFileSync(path)), {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file}"`,
    });
    id = created.id;
    console.log(`  ↑ media ${file} → ${id}`);
  }
  if (alt) await api("POST", `/media/${id}`, { alt_text: alt }).catch(() => {});
  mediaCache.set(file, id);
  return id;
}

/** Creates or updates an entry of a post type, matched by slug. */
async function upsert(rest, slug, data) {
  const existing = await api("GET", `/${rest}?slug=${encodeURIComponent(slug)}&status=any&context=edit&_fields=id`);
  const body = { status: "publish", slug, ...data };
  if (existing[0]?.id) {
    await api("POST", `/${rest}/${existing[0].id}`, body);
    return existing[0].id;
  }
  const created = await api("POST", `/${rest}`, body);
  return created.id;
}

async function category(name) {
  const slug = slugify(name);
  const found = await api("GET", `/categories?slug=${slug}&_fields=id`);
  if (found[0]) return found[0].id;
  return (await api("POST", "/categories", { name, slug })).id;
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const link = (title, url = "#") => ({ title, url, target: "" });
const p = (...paras) => paras.map((t) => `<p>${t}</p>`).join("\n");

/* ------------------------------------------------------------------ */
/* Demo content (same as frontend/src/lib/demo.js)                     */
/* ------------------------------------------------------------------ */
const SERVICES = [
  ["Road Transport", "International trailer transport for goods along key EU lanes, ensuring safe and timely delivery.", "service-road.png", "icon-road.svg"],
  ["Customs", "Customs support and guidance for shipments, helping firms manage forms and global rules.", "service-customs.png", "icon-customs.svg"],
  ["Projects", "Project transport for complex heavy cargo, with skilled planning and safe global cargo handling.", "service-projects.png", "icon-projects.svg"],
  ["Liner Agency", "Liner agency services connecting shipping lines with key ports, markets, and expert local teams.", "service-liner.png", "icon-liner.svg"],
  ["Freight Forwarding", "Sea and air freight forwarding for global businesses, with agile and dependable cargo solutions.", "service-freight.png", "icon-freight.svg"],
  ["Value Added Service", "Value added services for storage, delivery, insurance and cross trade, easing global cargo flow.", "service-vas.jpg", "icon-vas.svg"],
];

const INDUSTRIES = [
  ["Pharmaceuticals & medical", "ind-pharma.svg", "Temperature-controlled, GDP-compliant transport for medicines, medical devices and life-science goods."],
  ["Oversized & heavy lift", "ind-oversized.svg", "Engineered transport for oversized, heavy and out-of-gauge cargo, from route surveys to permits."],
  ["Temperature controlled", "ind-temperature.svg", "Fresh and frozen food, chemicals and other temperature-sensitive goods, moved across Sweden and worldwide."],
  ["Industrial & manufacturing", "ind-industrial.svg", "Reliable inbound and outbound flows for factories, machinery and spare parts."],
  ["Chemicals", "ind-chemicals.svg", "Safe, certified handling and transport of dangerous goods and chemical products."],
  ["Defence & public sector", "ind-defence.svg", "Secure, compliant logistics for defence, authorities and public-sector projects."],
];

const CASES = [
  {
    title: "Benete Bay: A fixed-line setup for an odd niche location",
    slug: "benete-bay",
    image: "case-benete.png",
    tags: "Sea freight, Liner agency",
    stat_value: "19",
    stat_label: "days from Karlstad to Port Mellon",
  },
  {
    title: "Moving enormous industrial platforms across the world",
    slug: "industrial-platforms",
    image: "case-platforms.png",
    tags: "Project transport, Oversized cargo",
    stat_value: "80",
    stat_label: "tonnes transported to Germany",
  },
];

const TEAM = [
  ["Jason Marverick", "Road transport specialist", "Gothenburg", ["Road Transport"]],
  ["Annika Ahlkvist", "Key account manager", "Gothenburg", ["Road Transport", "Customs"]],
  ["Jesper Nilsson", "Site manager", "Norrkoping", ["Road Transport"]],
];

// [region, type, name, countries]
const DESTINATIONS = [
  ["europe", "road", "Central Europe", ["DE", "AT", "CH", "SK", "HU"]],
  ["europe", "road", "Western Europe", ["FR", "BE", "NL", "LU", "IE"]],
  ["europe", "road", "UK", ["GB"]],
  ["europe", "road", "Italy", ["IT"]],
  ["europe", "road", "Spain", ["ES"]],
  ["europe", "road", "Portugal", ["PT"]],
  ["europe", "road", "Poland", ["PL"]],
  ["europe", "road", "Czech Republic", ["CZ"]],
  ["europe", "road", "Ukraine", ["UA"]],
  ["europe", "road", "Balkans", ["SI", "HR", "BA", "RS", "ME", "MK", "AL"]],
  ["europe", "road", "Romania", ["RO", "MD"]],
  ["europe", "road", "Bulgaria", ["BG"]],
  ["europe", "road", "Greece", ["GR"]],
  ["asia", "road", "Turkey", ["TR"]],
  ["asia", "road", "Caucasus", ["GE", "AM", "AZ"]],
  ["asia", "road", "Kazakhstan", ["KZ"]],
  ["asia", "road", "Middle East", ["SA", "AE", "OM", "YE", "IQ", "IR", "JO", "SY", "KW", "QA", "IL", "LB"]],
  ["asia", "sea", "India", ["IN"]],
  ["asia", "sea", "Asia", ["CN", "MN", "JP", "KR"]],
  ["africa", "road", "North Africa", ["MA", "DZ", "TN", "LY", "EG"]],
  ["africa", "liner", "Africa", ["NG", "KE", "ZA", "AO", "GH"]],
  ["americas", "liner", "North America", ["US", "CA"]],
  ["americas", "liner", "Caribbean & Central America", ["MX", "GT", "PA", "CU"]],
  ["americas", "liner", "South America", ["BR", "AR", "CL", "CO", "PE"]],
  ["americas", "liner", "Australia", ["AU"]],
  ["americas", "liner", "Pacific Ocean", []],
];

// [title, category, location, date, image|null]
const POSTS = [
  ["Update on the situation in the Middle East", "Sea freight", "Middle East", "2026-03-11T09:00:00", null],
  ["Naming of Höegh Moonlight in Gothenburg", "Liner agency", "Gothenburg", "2025-09-05T09:00:00", "insight-moonlight.png"],
  ["An insight into Höegh Autoliners and X-Press Feeders' journeys towards more sustainable maritime transport", "Liner agency", "Global", "2024-07-03T09:00:00", "insight-hoegh-autoliners.png"],
  ["CR Cargo Baltic becomes SSL Baltic – same team, new name!", "Company news", "Lithuania", "2025-08-01T09:00:00", "insight-baltic.png"],
  ["Collaboration between SSL Customs and LCS Container Solutions", "Customs clearance", "Sweden", "2025-02-27T09:00:00", null],
];

/* ------------------------------------------------------------------ */
/* Import                                                              */
/* ------------------------------------------------------------------ */
async function main() {
  const me = await api("GET", "/users/me?context=edit&_fields=name,roles");
  console.log(`Signed in as ${me.name} (${(me.roles || []).join(", ")}) on ${WP}\n`);

  console.log("Services");
  const serviceIds = {};
  for (const [i, [title, description, photo, icon]] of SERVICES.entries()) {
    serviceIds[title] = await upsert("services", slugify(title), {
      title,
      menu_order: i + 1,
      excerpt: description,
      content: p(description),
      featured_media: await media(photo, title),
      acf: { icon: await media(icon), short_description: description },
    });
    console.log(`  ✓ ${title}`);
  }

  console.log("Industries");
  const truck = await media("industry-truck.png", "Truck on the road");
  for (const [i, [title, icon, description]] of INDUSTRIES.entries()) {
    await upsert("industries", slugify(title), {
      title,
      menu_order: i + 1,
      excerpt: description,
      content: p(description),
      featured_media: truck,
      acf: { icon: await media(icon), short_description: description },
    });
    console.log(`  ✓ ${title}`);
  }

  console.log("Customer cases");
  const caseIds = [];
  for (const c of CASES) {
    caseIds.push(await upsert("cases", c.slug, {
      title: c.title,
      content: p(`${c.stat_value} ${c.stat_label}.`, "Full case story coming soon."),
      featured_media: await media(c.image, c.title),
      acf: { tags: c.tags, stat_value: c.stat_value, stat_label: c.stat_label },
    }));
    console.log(`  ✓ ${c.title}`);
  }

  console.log("Team members");
  for (const [i, [name, role, location, services]] of TEAM.entries()) {
    await upsert("team", slugify(name), {
      title: name,
      menu_order: i + 1,
      acf: {
        role,
        location,
        email: `${slugify(name).replace(/-/g, ".")}@example.com`,
        services: services.map((s) => serviceIds[s]).filter(Boolean),
      },
    });
    console.log(`  ✓ ${name}`);
  }

  console.log("Destinations");
  for (const [i, [region, type, name, countries]] of DESTINATIONS.entries()) {
    await upsert("destinations", slugify(name), { title: name, menu_order: i + 1, acf: { countries, type, region } });
  }
  console.log(`  ✓ ${DESTINATIONS.length} destinations`);

  console.log("Insight posts");
  const categoryIds = {};
  for (const [title, cat, location, date, image] of POSTS) {
    categoryIds[cat] = await category(cat);
    await upsert("posts", slugify(title).slice(0, 80), {
      title,
      date,
      categories: [categoryIds[cat]],
      content: p("Demo article. Replace this text with the real story."),
      ...(image ? { featured_media: await media(image, title) } : {}),
      acf: { location },
    });
    console.log(`  ✓ ${title}`);
  }

  console.log("Homepage sections");
  const site = await fetch(`${WP}/wp-json/headless/v1/site`).then((r) => r.json());
  const frontId = site.front_page_id;
  if (!frontId) throw new Error("No front page set (Settings → Reading → Homepage).");
  await api("POST", `/pages/${frontId}`, {
    acf: {
      page_builder: [
        {
          acf_fc_layout: "home_hero",
          background_image: await media("hero.png", "Container ship at sea"),
          title: "We create value",
          title_alt: "Beyond Borders",
          intro: "Scandinavian Shipping & Logistics connects the Nordics to the world, moving cargo door to door with one accountable partner.",
          button: link("View solutions"),
          scroll_label: "SCROLL DOWN",
        },
        { acf_fc_layout: "services_section", link_label: "Learn more" }, // no "services" = all, by Order
        {
          acf_fc_layout: "intro_section",
          eyebrow: "WHO WE ARE",
          title: "Connecting businesses to the world through *personal logistics* solutions.",
          lead: "We're an independent Swedish logistics partner, connecting businesses through reliable transport solutions and specialist expertise.",
          text: "From everyday shipments to complex projects, we combine international reach with local knowledge and personal service. Our experienced team works closely with every customer to keep goods moving smoothly.",
          button: link("Discover more"),
        },
        {
          acf_fc_layout: "counter_section",
          eyebrow: "THE SSL ADVANTAGE",
          title: "Trusted\nacross borders",
          button: link("Explore destinations"),
          counters: [
            { label: "FOUNDED", value: "1999", show_plus: false },
            { label: "COUNTRIES SERVED", value: "100", show_plus: true },
            { label: "ANNUAL SHIPMENT", value: "35K", show_plus: true },
            { label: "MSEK REVENUE", value: "750", show_plus: false },
          ],
        },
        {
          acf_fc_layout: "markets_section",
          title: "We connect markets worldwide",
          drag_label: "Drag",
          legend_road: "Road transport",
          legend_sea: "Sea & air freight",
          legend_liner: "Liner agency",
          region_europe: "Europe",
          region_asia: "Asia & Middle East",
          region_africa: "Africa",
          region_americas: "Americas & Oceania",
        },
        {
          acf_fc_layout: "casestudies_section",
          eyebrow: "CUSTOMER CASES",
          title: "When the standard route won’t work, *we build one*",
          button: link("All customer cases"),
          read_more_label: "Read full case",
        },
        {
          acf_fc_layout: "industries_section",
          eyebrow: "industries",
          title: "Specialist transport for cargo requiring *extra care*",
          intro: "We’re an independent Swedish logistics provider with certified standards, customs expertise since 1984, and personal service.",
          default_active: 3,
          button_label: "Learn more",
        },
        {
          acf_fc_layout: "contact_finder_section",
          background_image: await media("contact-bg.png", "The SSL team"),
          eyebrow: "People behind the delivery",
          title: "Real people. Real expertise. Always within reach.",
          text: "Behind every shipment is a dedicated specialist who understands your business, answers your questions and helps you move forward with confidence.",
          panel_title: "Find your contact",
          select_label: "I need help with",
          footer_text: "Not sure who to ask?",
          button: link("Meet the whole team"),
        },
        {
          acf_fc_layout: "insights_section",
          eyebrow: "Insights",
          title: "Insights from the people who move your freight.",
          button: link("View all insights"),
          badge_label: "News",
        },
      ],
    },
  });
  console.log(`  ✓ 9 sections on page ${frontId}`);

  await seedHeaderFooter({ serviceIds, caseIds, categoryIds });

  console.log("\nDone.");
}

/* ------------------------------------------------------------------ */
/* Header + footer (Theme Options, menu, pages)                        */
/* ------------------------------------------------------------------ */
const linkOf = async (rest, id) => (await api("GET", `/${rest}/${id}?_fields=link`)).link;
const button = (title, url) => ({ title, link: { title, url, target: "" } });

async function seedHeaderFooter({ serviceIds, caseIds, categoryIds }) {
  console.log("Pages (About SSL, Contact)");
  const about = await upsert("pages", "about-ssl", {
    title: "About SSL",
    content: p("Scandinavian Shipping & Logistics is an independent Swedish logistics partner."),
    acf: {
      page_builder: [
        { acf_fc_layout: "hero_section", background_image: await media("hero.png"), eyebrow: "About SSL", title: "Connecting the Nordics to the *world*", intro: "An independent Swedish logistics partner since 1999." },
        { acf_fc_layout: "content_section", eyebrow: "Who we are", title: "Personal logistics, international reach", content: p("From everyday shipments to complex projects, we combine international reach with local knowledge and personal service.") },
      ],
    },
  });
  const contact = await upsert("pages", "contact", {
    title: "Contact",
    content: p("Get in touch with a specialist."),
    acf: {
      page_builder: [
        { acf_fc_layout: "hero_section", background_image: await media("contact-bg.png"), eyebrow: "Contact", title: "Talk to a *specialist*", intro: "A named specialist gets back to you with a plan and a price, usually the same working day." },
        { acf_fc_layout: "content_section", title: "Head office", content: p("Scandinavian Shipping & Logistics AB, Box 1039<br>SE-405 22 Gothenburg, Sweden", "Phone: +46 (0) 31 337 87 70") },
      ],
    },
  });
  const aboutUrl = await linkOf("pages", about);
  const contactUrl = await linkOf("pages", contact);
  const blogUrl = `${WP}/blog/`;
  const firstServiceUrl = await linkOf("services", Object.values(serviceIds)[0]);
  console.log("  ✓ About SSL, Contact");

  console.log("Menu (SSL main menu)");
  const menus = await api("GET", "/menus?per_page=100&context=edit&_fields=id,name");
  let menuId = menus.find((m) => m.name === "SSL main menu")?.id;
  if (!menuId) menuId = (await api("POST", "/menus", { name: "SSL main menu" })).id;
  const oldItems = await api("GET", `/menu-items?menus=${menuId}&per_page=100&context=edit&_fields=id`);
  for (const it of oldItems) await api("DELETE", `/menu-items/${it.id}?force=true`);
  let order = 0;
  const item = async (data, parent = 0) =>
    (await api("POST", "/menu-items", { status: "publish", menus: menuId, parent, menu_order: ++order, ...data })).id;
  const solutions = await item({ title: "Solutions", type: "custom", url: firstServiceUrl });
  for (const [title, id] of Object.entries(serviceIds)) await item({ title, type: "post_type", object: "service", object_id: id }, solutions);
  const insights = await item({ title: "Insights", type: "custom", url: blogUrl });
  for (const [title, id] of Object.entries(categoryIds)) await item({ title, type: "taxonomy", object: "category", object_id: id }, insights);
  const aboutItem = await item({ title: "About SSL", type: "post_type", object: "page", object_id: about });
  await item({ title: "Customer cases", type: "post_type", object: "case", object_id: caseIds[0] }, aboutItem);
  await item({ title: "Our people", type: "post_type", object: "page", object_id: contact }, aboutItem);
  await item({ title: "Contact", type: "post_type", object: "page", object_id: contact });
  console.log(`  ✓ ${order} menu items`);

  console.log("Theme Options (header + footer)");
  const serviceLinks = [];
  for (const [title, id] of Object.entries(serviceIds).slice(0, 5)) serviceLinks.push({ link: { title, url: await linkOf("services", id), target: "" } });
  const fields = {
    header_menu: menuId,
    header_contact_button: button("Contact expert", contactUrl),
    header_quote_button: button("Get a quote", contactUrl),
    footer_cta_heading: "*Have cargo to move?*\nLet’s talk.",
    footer_cta_text: "Tell us what you need to move. A named specialist gets back to you with a plan and a price, usually the same working day.",
    footer_cta_secondary: button("Contact a specialist", contactUrl),
    footer_cta_primary: button("Get a quote", contactUrl),
    footer_background: await media("footer-bg.png", "Container port at dusk"),
    footer_note: "Call the port agency 24/7 on +46 703 26 50 61.",
    footer_phone: "+46 (0) 31 337 87 70",
    footer_contacts_button: button("All contacts & offices", contactUrl),
    footer_columns: [
      { heading: "Our solutions", links: serviceLinks, more_link: { title: "All solutions", url: firstServiceUrl, target: "" } },
      {
        heading: "SSL",
        links: [
          { link: { title: "About us", url: aboutUrl, target: "" } },
          { link: { title: "Our people", url: contactUrl, target: "" } },
          { link: { title: "Customer cases", url: await linkOf("cases", caseIds[0]), target: "" } },
          { link: { title: "Insights", url: blogUrl, target: "" } },
          { link: { title: "Contact us", url: contactUrl, target: "" } },
          { link: { title: "Career", url: aboutUrl, target: "" } },
        ],
        more_link: null,
      },
    ],
    head_office_title: "Head office",
    head_office_address: "Scandinavian Shipping & Logistics AB, Box 1039\nSE-405 22 Gothenburg, Sweden",
    social_title: "Follow us on",
    social_links: [
      { title: "LinkedIn", icon: await media("social-linkedin.png"), url: "https://www.linkedin.com/" },
      { title: "YouTube", icon: await media("footer-youtube.svg"), url: "https://www.youtube.com/" },
    ],
    footer_wordmark: await media("footer-wordmark.png", "Scandinavian"),
    copyright: "© 2026 Scandinavian Shipping & Logistics AB",
    legal_links: [
      { title: "Privacy Policy", link: { title: "Privacy Policy", url: aboutUrl, target: "" } },
      { title: "Cookies", link: { title: "Cookies", url: aboutUrl, target: "" } },
      { title: "Terms & conditions", link: { title: "Terms & conditions", url: aboutUrl, target: "" } },
    ],
  };
  const languages = await fetch(`${WP}/wp-json/headless/v1/languages`).then((r) => r.json()).catch(() => []);
  const list = Array.isArray(languages) ? languages : languages?.languages || [];
  const codes = list.length ? list.map((l) => l.code) : [""];
  for (const code of codes) {
    const res = await api("POST", `${WP}/wp-json/headless/v1/options${code ? `?lang=${code}` : ""}`, { fields });
    const failed = Object.entries(res.saved || {}).filter(([, ok]) => !ok).map(([k]) => k);
    console.log(`  ✓ ${code || "default"}: ${Object.keys(res.saved || {}).length} fields${failed.length ? ` (unchanged: ${failed.join(", ")})` : ""}`);
  }
}

main().catch((e) => {
  console.error("\n✗", e.message);
  process.exit(1);
});
