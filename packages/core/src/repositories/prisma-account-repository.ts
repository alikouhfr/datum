import type { Db } from "@datum/db";
import type { AccountRepository } from "../ports/account-repository";

export const createPrismaAccountRepository = (db: Db): AccountRepository => ({
  findByEmail: async (email) => {
    const row = await db.user.findUnique({
      where: { email },
      include: { agency: { select: { name: true } } },
    });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      agencyId: row.agencyId,
      agencyName: row.agency?.name ?? null,
      passwordHash: row.passwordHash,
      deletedAt: row.deletedAt,
    };
  },

  touchLogin: async (userId, at) => {
    await db.user.update({ where: { id: userId }, data: { lastLoginAt: at } });
  },
});
