import { resolve } from "node:path";
import { createLocalFileStorage } from "@datum/core";
import type { FileStorage } from "@datum/core";

// One FileStorage per server process. The pipeline CLI writes to the same root through
// its own adapter instance; AUTH_SECRET doubles as the HMAC key for signed reads.
const store = globalThis as typeof globalThis & { __datumStorage?: FileStorage };

export const getStorage = (): FileStorage => {
  if (!store.__datumStorage) {
    const secret = process.env["AUTH_SECRET"];
    if (!secret) throw new Error("AUTH_SECRET is missing from the environment");
    const root = process.env["DATUM_STORAGE_DIR"] ?? resolve(process.cwd(), "../../.storage");
    store.__datumStorage = createLocalFileStorage({ root, secret });
  }
  return store.__datumStorage;
};
