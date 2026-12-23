/**
 * Turns CPT entries (normalizePost output) into the props the sections use.
 * Field names = ACF fields on each post type (SECTIONS.md §2).
 */
import { getCurrentLanguage } from "./i18n";
import { entryPath, getEntries } from "./wordpress";
import { relationIds, toImage } from "./content";
import { stripHtml } from "./utils";
import { regionForCountries, toNumericId } from "./countries";
import { localizePath } from "./languages-config";

/** The "Our people" page; each person's card there has id = the team member's slug. */
export const OUR_PEOPLE_PATH = "/our-people";

const text = (v) => stripHtml(v || "");

export async function getServiceCards(ids) {
  const language = await getCurrentLanguage();
  return (await getEntries("service", { ids: relationIds(ids) })).map((e) => ({
    id: e.id,
    title: text(e.title),
    description: e.acf?.short_description || text(e.excerpt),
    image: e.acf?.card_image ? toImage(e.acf.card_image) : e.featuredImage,
    icon: e.acf?.icon || null,
    href: entryPath("service", e.slug, language),
  }));
}

export async function getIndustryCards(ids) {
  const language = await getCurrentLanguage();
  return (await getEntries("industry", { ids: relationIds(ids) })).map((e) => ({
    id: e.id,
    title: text(e.title),
    description: e.acf?.short_description || text(e.excerpt),
    image: e.featuredImage,
    icon: e.acf?.icon || null,
    href: entryPath("industry", e.slug, language),
  }));
}

export async function getCaseCards(ids, perPage = 6) {
  const language = await getCurrentLanguage();
  const list = relationIds(ids);
  return (await getEntries("case", { ids: list, perPage: list.length ? undefined : perPage })).map((e) => ({
    id: e.id,
    title: text(e.title),
    image: e.featuredImage,
    tags: e.acf?.tags || "",
    stat_value: e.acf?.stat_value || "",
    stat_label: e.acf?.stat_label || "",
    href: entryPath("case", e.slug, language),
  }));
}

/** Team members; `services` = IDs of the Service entries they handle. */
export async function getTeam(ids) {
  const language = await getCurrentLanguage();
  const list = relationIds(ids);
  return (await getEntries("team", { ids: list.length ? list : undefined })).map((e) => ({
    id: e.id,
    name: text(e.title),
    role: e.acf?.role || "",
    location: e.acf?.location || "",
    // Their card on the Our people page (QA Dec 2026); `contact_link` still overrides it.
    link: e.acf?.contact_link || (e.slug ? { url: `${localizePath(OUR_PEOPLE_PATH, language)}#${e.slug}`, title: text(e.title), target: "" } : null),
    slug: e.slug || "",
    email: e.acf?.email || "",
    image: e.featuredImage,
    services: relationIds(e.acf?.services),
  }));
}

function toPin(lat, lng) {
  if (lat === "" || lat == null || lng === "" || lng == null) return null;
  const [y, x] = [Number(lat), Number(lng)];
  return Number.isFinite(y) && Number.isFinite(x) && Math.abs(y) <= 90 && Math.abs(x) <= 180 ? [x, y] : null;
}

/**
 * Destinations: title = list name, countries = ISO alpha-2 codes (borders + pin on the globe),
 * type = road | sea | liner, region = list column ("auto" = from the countries' continent).
 */
export async function getDestinations() {
  const language = await getCurrentLanguage();
  return (await getEntries("destination")).map((e) => {
    const countries = (Array.isArray(e.acf?.countries) ? e.acf.countries : [e.acf?.countries]).filter(Boolean);
    const region = e.acf?.region && e.acf.region !== "auto" ? e.acf.region : regionForCountries(countries);
    return {
      id: e.id,
      name: text(e.title),
      region,
      type: e.acf?.type || "road",
      mapIds: countries.map(toNumericId).filter(Boolean),
      // Optional manual pin [longitude, latitude]; required for entries without countries.
      pin: toPin(e.acf?.pin_lat, e.acf?.pin_lng),
      // The destination's own page (/destinations/<slug>): list name, pin, area and name pill link to it.
      link: e.slug ? { href: entryPath("destination", e.slug, language) } : null,
    };
  });
}
