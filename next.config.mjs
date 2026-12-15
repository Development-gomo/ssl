/** @type {import('next').NextConfig} */

// Allow next/image to load media from the WordPress uploads folder.
const wpUrl = new URL(process.env.WORDPRESS_URL || "http://localhost:8080");
const isLocalWp = ["localhost", "127.0.0.1"].includes(wpUrl.hostname) || wpUrl.hostname.endsWith(".local");

const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,

  images: {
    remotePatterns: [
      {
        protocol: wpUrl.protocol.replace(":", ""),
        hostname: wpUrl.hostname,
        port: wpUrl.port,
        pathname: "/**/wp-content/uploads/**",
      },
      // Add extra hosts here if media is served from a CDN, e.g.
      // { protocol: "https", hostname: "cdn.example.com" },
    ],
    // 90 for photos (CoverImage), so they stay crisp; Next 16 only allows listed qualities.
    qualities: [75, 90],
    // A local WordPress (LocalWP / XAMPP) resolves to a private IP.
    dangerouslyAllowLocalIP: isLocalWp,
  },

  // WordPress uploads served from the frontend's own origin (/wp-uploads/...). Needed for
  // files the browser fetches in CORS mode, e.g. SVG icons used as CSS masks (MaskIcon):
  // the WordPress server sends no Access-Control-Allow-Origin header.
  async rewrites() {
    const base = `${wpUrl.origin}${wpUrl.pathname.replace(/\/+$/, "")}`;
    return [{ source: "/wp-uploads/:path*", destination: `${base}/wp-content/uploads/:path*` }];
  },
};

export default nextConfig;
