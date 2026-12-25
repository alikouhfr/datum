import type { MetadataRoute } from "next";

const manifest = (): MetadataRoute.Manifest => ({
  name: "Datum — measured property",
  short_name: "Datum",
  description: "Measured property listings, cut-by-floor 3D models and the pin at the entrance.",
  start_url: "/ir",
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
