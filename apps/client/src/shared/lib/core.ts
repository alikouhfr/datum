import { resolve } from "node:path";
import { createCore, createDevSmsProvider } from "@datum/core";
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
    const smsLogPath = process.env["DATUM_SMS_LOG"] ?? resolve(process.cwd(), "../../.storage/sms-dev.log");
    store.__datum = {
      db,
      core: createCore(db, {
        sms: createDevSmsProvider({ logPath: smsLogPath }),
        otpSecret: process.env["AUTH_SECRET"] ?? "datum-local-otp-secret",
      }),
    };
  }
  return store.__datum.core;
};
