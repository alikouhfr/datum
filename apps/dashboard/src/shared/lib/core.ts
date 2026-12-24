import { resolve } from "node:path";
import { createCore, createLocalFileStorage } from "@datum/core";
import type { Core } from "@datum/core";
import { createDb } from "@datum/db";
import type { Db } from "@datum/db";

// One Prisma client + core graph per server process, with the local FileStorage adapter
// (same .storage root as the client app's signed file route) wired into the workspace.
const store = globalThis as typeof globalThis & { __datumDashboard?: { db: Db; core: Core } };

export const getCore = (): Core => {
  if (!store.__datumDashboard) {
    const databaseUrl = process.env["DATABASE_URL"];
    if (!databaseUrl) throw new Error("DATABASE_URL is missing from the environment");
    const secret = process.env["AUTH_SECRET"];
    if (!secret) throw new Error("AUTH_SECRET is missing from the environment");
    const root = process.env["DATUM_STORAGE_DIR"] ?? resolve(process.cwd(), "../../.storage");
    const db = createDb(databaseUrl);
    const storage = createLocalFileStorage({ root, secret, basePath: "/api/media" });
    store.__datumDashboard = { db, core: createCore(db, { storage }) };
  }
  return store.__datumDashboard.core;
};
