import type { UserRole } from "@datum/contracts";

export type AuthUserRecord = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string | null;
  agencyName: string | null;
  passwordHash: string | null;
  deletedAt: Date | null;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string | null;
  agencyName: string | null;
};

export type AccountRepository = {
  findByEmail: (email: string) => Promise<AuthUserRecord | null>;
  touchLogin: (userId: string, at: Date) => Promise<void>;
};
