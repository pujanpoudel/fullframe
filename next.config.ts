import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/webp"] },
  async redirects() {
    return [
      { source: "/about", destination: "/team", permanent: true },
      { source: "/start-a-project/:path*", destination: "/packages", permanent: true },
      { source: "/case-studies", destination: "/work", permanent: false },
      { source: "/case-studies/:slug", destination: "/work/:slug", permanent: false },
      { source: "/arts-culture", destination: "/blog", permanent: false },
      { source: "/story/:slug", destination: "/blog/:slug", permanent: false },
    ];
  },
};

export default config;
