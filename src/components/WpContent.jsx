import { rewriteContentLinks } from "@/lib/wordpress";

/**
 * Renders HTML produced by the WordPress block editor.
 * Content comes from your own CMS (trusted editors), so it is injected as-is.
 */
export default function WpContent({ html, className = "" }) {
  return (
    <div
      className={`wp-content ${className}`}
      dangerouslySetInnerHTML={{ __html: rewriteContentLinks(html) }}
    />
  );
}
