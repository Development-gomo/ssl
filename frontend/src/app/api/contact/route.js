/**
 * Contact Form 7 submission proxy.
 *
 * The browser posts the CF7 form here (multipart/form-data); we forward it to
 * WordPress:  POST /wp-json/contact-form-7/v1/contact-forms/{id}/feedback
 * CF7 then validates, sends mail and returns its (translated) messages.
 *
 * Going through Next.js keeps WordPress off the browser's radar (no CORS)
 * and lets you add rate limiting / captcha checks in one place.
 */
import { WP_API } from "@/lib/config";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB incl. file uploads

export async function POST(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BYTES) {
    return Response.json({ status: "mail_failed", message: "Payload too large." }, { status: 413 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ status: "mail_failed", message: "Invalid form data." }, { status: 400 });
  }

  // CF7 puts the numeric form id in a hidden "_wpcf7" field.
  const formId = String(formData.get("_wpcf7") || "");
  if (!/^\d+$/.test(formId)) {
    return Response.json({ status: "mail_failed", message: "Unknown form." }, { status: 400 });
  }

  // Honeypot: add <input name="website" hidden> in CF7 to catch simple bots.
  if (formData.get("website")) {
    return Response.json({ status: "mail_sent", message: "" });
  }

  try {
    const res = await fetch(`${WP_API}/contact-form-7/v1/contact-forms/${formId}/feedback`, {
      method: "POST",
      body: formData,
      headers: {
        Accept: "application/json",
        "User-Agent": request.headers.get("user-agent") || "Next.js",
        "Accept-Language": request.headers.get("accept-language") || "",
        "X-Forwarded-For": request.headers.get("x-forwarded-for") || "",
      },
      signal: AbortSignal.timeout(20000),
    });

    const data = await res.json().catch(() => null);
    if (!data) {
      return Response.json(
        { status: "mail_failed", message: `WordPress returned ${res.status}.` },
        { status: 502 }
      );
    }

    // CF7 answers 200 for validation errors too; pass its JSON straight through.
    return Response.json(data, { status: res.ok ? 200 : res.status });
  } catch (error) {
    console.error("[contact] CF7 request failed:", error.message);
    return Response.json({ status: "mail_failed", message: "" }, { status: 502 });
  }
}
