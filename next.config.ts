import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/webp"] },
  async redirects() {
    return [{ source: "/start-a-project/:path*", destination: "/packages", permanent: true }];
  },
};

export default config;
