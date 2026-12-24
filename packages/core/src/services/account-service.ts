import bcrypt from "bcryptjs";
import type { AccountRepository, AuthUser, AuthUserRecord } from "../ports/account-repository";

export type AccountService = {
  verifyCredentials: (email: string, password: string) => Promise<AuthUser | null>;
};

const toAuthUser = (record: AuthUserRecord): AuthUser => ({
  id: record.id,
  name: record.name,
  email: record.email,
  role: record.role,
  agencyId: record.agencyId,
  agencyName: record.agencyName,
});

// Dashboard sign-in only: agency staff and platform admins carry a bcrypt hash; client
// accounts (phone OTP, Phase 7) have none and can never sign in here.
export const createAccountService = (repository: AccountRepository): AccountService => ({
  verifyCredentials: async (email, password) => {
    if (!email || !password) return null;
    const record = await repository.findByEmail(email.trim().toLowerCase());
    if (!record || record.deletedAt || !record.passwordHash) return null;
    if (record.role === "CLIENT") return null;
    const matches = await bcrypt.compare(password, record.passwordHash);
    if (!matches) return null;
    await repository.touchLogin(record.id, new Date());
    return toAuthUser(record);
  },
});
