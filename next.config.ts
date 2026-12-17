import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // Pin tracing to this project (a stray lockfile in the home folder otherwise confuses Next).
  outputFileTracingRoot: __dirname,
  async headers() {
    // Static images, video and icons in /public: cache for a week and refresh quietly in the background.
    const cached = "public, max-age=604800, stale-while-revalidate=86400";
    // Only files with a media extension match, never the /blog and /work pages themselves.
    const media = ":file([^/]+\\.(?:jpg|jpeg|png|webp|avif|mp4|webm|svg))";
    return [`/blog/${media}`, `/work/${media}`, `/icons/${media}`, `/${media}`]
      .map(source => ({ source, headers: [{ key: "Cache-Control", value: cached }] }));
  },
  images: { formats: ["image/webp"] },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.fullframe.com.np" }],
        destination: "https://fullframe.com.np/:path*",
        permanent: true,
      },
      { source: "/about", destination: "/team", permanent: true },
      { source: "/start-a-project/:path*", destination: "/packages", permanent: true },
      // Packages, Start a project and Contact are one page now.
      { source: "/contact", destination: "/packages", permanent: false },
      { source: "/case-studies", destination: "/work", permanent: false },
      { source: "/case-studies/:slug", destination: "/work/:slug", permanent: false },
      { source: "/arts-culture", destination: "/blog", permanent: false },
      { source: "/story/:slug", destination: "/blog/:slug", permanent: false },
    ];
  },
};

export default config;
