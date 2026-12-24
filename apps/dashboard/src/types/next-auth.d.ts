import type { UserRole } from "@datum/contracts";
import type { DefaultSession } from "next-auth";

// Auth.js augments by declaration merging, so these three blocks must be interfaces
// (the dashboard eslint config switches the type-alias rule off for this file only).
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      agencyId: string | null;
      role: UserRole;
      agencyName: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    agencyId?: string | null;
    role?: UserRole;
    agencyName?: string | null;
  }
}

