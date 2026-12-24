import { resolve } from "node:path";
import { createLocalFileStorage } from "@datum/core";
import type { FileStorage } from "@datum/core";

// Same local storage root the core workspace service writes media to; signed read URLs
// point at the dashboard's /api/media/[...key] route.
const store = globalThis as typeof globalThis & { __datumDashboardStorage?: FileStorage };

export const storageRoot = (): string => process.env["DATUM_STORAGE_DIR"] ?? resolve(process.cwd(), "../../.storage");

export const storagePathFor = (key: string): string => resolve(storageRoot(), key);

export const getStorage = (): FileStorage => {
  if (!store.__datumDashboardStorage) {
    const secret = process.env["AUTH_SECRET"];
    if (!secret) throw new Error("AUTH_SECRET is missing from the environment");
    store.__datumDashboardStorage = createLocalFileStorage({ root: storageRoot(), secret, basePath: "/api/media" });
  }
  return store.__datumDashboardStorage;
};
