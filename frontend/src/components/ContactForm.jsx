import { getContactForm } from "@/lib/wordpress";

/**
 * Render a Contact Form 7 form anywhere in your JSX:
 *
 *   <ContactForm id="a1b2c3d" />   // id or hash from the CF7 shortcode
 *
 * The form is loaded in the current language (WPML-translated form if one
 * exists). Forms placed inside WordPress page content via the shortcode
 * work automatically — you don't need this component for those.
 */
export default async function ContactForm({ id, className = "" }) {
  const form = await getContactForm(id);

  if (!form) {
    if (process.env.NODE_ENV !== "production") {
      return <p className="muted">Contact form “{id}” not found (is the Headless Helper plugin active?).</p>;
    }
    return null;
  }

  return <div className={`contact-form ${className}`} dangerouslySetInnerHTML={{ __html: form.html }} />;
}
