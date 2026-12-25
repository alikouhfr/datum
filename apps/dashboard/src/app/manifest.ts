import type { MetadataRoute } from "next";

const manifest = (): MetadataRoute.Manifest => ({
  name: "Datum — agency dashboard",
  short_name: "Datum",
  description: "Datum agency dashboard: inventory, listing editor, 3D models and inquiries.",
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#0F120F",
  theme_color: "#DE5120",
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});

export default manifest;
