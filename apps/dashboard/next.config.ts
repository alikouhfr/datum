import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import type { NextConfig } from "next";

// One .env at the repo root; Next only looks inside the app directory.
loadEnv({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Model uploads through server actions run up to 16 MB (the client blames the server's
  // 1 MB default); media uploads stay under 6 MB.
  experimental: {
    serverActions: { bodySizeLimit: "32mb" },
  },
  transpilePackages: [
    "@datum/contracts",
    "@datum/core",
    "@datum/db",
    "@datum/maps",
    "@datum/ui",
    "@datum/viewer",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
