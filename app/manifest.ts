import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ClimaSense",
    short_name: "ClimaSense",
    description: "Live weather, heat and dust alerts, and daily decisions for any place in the world, in English and Hausa.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f5f9",
    theme_color: "#1b4e8c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
