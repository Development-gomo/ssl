/**
 * Snapshot the active WPML languages into src/i18n/languages.json.
 *
 * Runs automatically before `npm run dev` and `npm run build`, or manually:
 *   npm run sync:languages
 *
 * The site also refreshes languages at runtime, so this snapshot is only the
 * fallback used when WordPress can't be reached. If the request fails, the
 * existing file is kept.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "src", "i18n", "languages.json");

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(path.join(root, file));
  } catch {
    // file doesn't exist – fine
  }
}

const wp = (process.env.WORDPRESS_URL || "").replace(/\/+$/, "");
if (!wp) {
  console.log("[sync-languages] WORDPRESS_URL not set – keeping existing languages.json");
  process.exit(0);
}

try {
  const res = await fetch(`${wp}/wp-json/headless/v1/languages`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} (is the Headless Helper plugin active?)`);

  const data = await res.json();
  if (!Array.isArray(data.languages) || !data.languages.length) throw new Error("no languages returned");

  const next = JSON.stringify({ default: data.default, languages: data.languages }, null, 2) + "\n";
  const prev = readFileSync(target, "utf8");
  if (next !== prev) {
    writeFileSync(target, next);
    console.log(`[sync-languages] Updated: ${data.languages.map((l) => l.slug).join(", ")}`);
  } else {
    console.log(`[sync-languages] Up to date: ${data.languages.map((l) => l.slug).join(", ")}`);
  }
} catch (error) {
  console.log(`[sync-languages] Skipped (${error.message}) – keeping existing languages.json`);
}
