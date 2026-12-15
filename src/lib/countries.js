/**
 * Country lookups for the globe (server-side).
 * Destinations store ISO 3166-1 alpha-2 codes (ACF select, choices from wordpress/acf/countries.json).
 */
import isoCountries from "i18n-iso-countries";
import { countries as countryInfo } from "countries-list";

const CONTINENT_TO_REGION = { EU: "europe", AS: "asia", AF: "africa", NA: "americas", SA: "americas", OC: "americas", AN: "americas" };

/** "SE" → 752 (the id used by the world-atlas map shapes), or null. */
export function toNumericId(alpha2) {
  const n = isoCountries.alpha2ToNumeric(String(alpha2 || "").toUpperCase());
  return n ? Number(n) : null;
}

/** Column of the destination list, from the first country's continent. */
export function regionForCountries(codes = []) {
  for (const code of codes) {
    const continent = countryInfo[String(code).toUpperCase()]?.continent;
    if (continent) return CONTINENT_TO_REGION[continent] || "europe";
  }
  return "europe";
}
