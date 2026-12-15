/**
 * On-demand revalidation webhook, called by the WordPress "headless-helper"
 * plugin whenever content changes.
 *
 * POST /api/revalidate
 * Header: x-revalidate-secret: <REVALIDATE_SECRET>
 * Body:   { "tags": ["posts", "pages"] }
 */
import { revalidateTag } from "next/cache";

const ALLOWED_TAGS = new Set([
  "posts",
  "pages",
  "categories",
  "menus",
  "site",
  "languages",
  "forms",
]);

export async function POST(request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("x-revalidate-secret") !== secret) {
    return Response.json({ revalidated: false, message: "Invalid secret" }, { status: 401 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    // Empty body – fall through to the default below.
  }

  const requested = Array.isArray(body.tags) ? body.tags : ["posts", "pages"];
  const tags = requested.filter((tag) => ALLOWED_TAGS.has(tag));

  // Webhooks can't use updateTag(), so expire immediately.
  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }

  return Response.json({ revalidated: true, tags, now: Date.now() });
}
