import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

export * from "./generated/prisma/client";

// The only place a client is constructed. Phase 9 swaps this for the HTTP adapter at
// the repository ports, not here.
export const createDb = (connectionString: string): PrismaClient =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

export type Db = PrismaClient;
