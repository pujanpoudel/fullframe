import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fullframe Studio",
    short_name: "Fullframe",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f8f7",
    theme_color: "#f8f8f7",
    icons: [
      { src: "/icons/fullframe-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/fullframe-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
