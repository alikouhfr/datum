import { createCore } from "@datum/core";
import type { Core } from "@datum/core";
import { createDb } from "@datum/db";
import type { Db } from "@datum/db";

// One client per server process. The pool opens on first query, so importing this
// module during a build does not connect.
const store = globalThis as typeof globalThis & { __datum?: { db: Db; core: Core } };

export const getCore = (): Core => {
  if (!store.__datum) {
    const databaseUrl = process.env["DATABASE_URL"];
    if (!databaseUrl) throw new Error("DATABASE_URL is missing from the environment");
    const db = createDb(databaseUrl);
    store.__datum = { db, core: createCore(db) };
  }
  return store.__datum.core;
};
