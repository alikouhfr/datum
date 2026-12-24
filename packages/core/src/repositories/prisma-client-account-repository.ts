import type { Db } from "@datum/db";
import type { ClientAccountRepository } from "../ports/client-account-repository";

const normalizePhone = (phone: string): string => phone.replace(/[\s-]/g, "");

export const createPrismaClientAccountRepository = (db: Db): ClientAccountRepository => ({
  createOtp: async ({ phone, codeHash, expiresAt }) => {
    await db.phoneOtp.create({ data: { phone: normalizePhone(phone), codeHash, expiresAt } });
  },

  latestOtp: async (phone) => {
    const row = await db.phoneOtp.findFirst({
      where: { phone: normalizePhone(phone), consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: { id: true, codeHash: true, attempts: true, expiresAt: true },
    });
    return row;
  },

  incrementOtpAttempts: async (id) => {
    await db.phoneOtp.update({ where: { id }, data: { attempts: { increment: 1 } } });
  },

  consumeOtp: async (id) => {
    await db.phoneOtp.update({ where: { id }, data: { consumedAt: new Date() } });
  },

  findOrCreateClient: async (phone) => {
    const normalized = normalizePhone(phone);
    const existing = await db.user.findUnique({
      where: { phone: normalized },
      select: { id: true, name: true, email: true, phone: true, locale: true },
    });
    if (existing) {
      await db.user.update({ where: { id: existing.id }, data: { phoneVerifiedAt: new Date(), lastLoginAt: new Date() } });
      return existing;
    }
    const digits = normalized.replace(/\D/g, "");
    const created = await db.user.create({
      data: {
        role: "CLIENT",
        name: `Buyer ${digits.slice(-4)}`,
        email: `${normalizePhone(phone)}@phone.datum.local`,
        phone: normalized,
        phoneVerifiedAt: new Date(),
        lastLoginAt: new Date(),
        locale: "fa-IR",
      },
      select: { id: true, name: true, email: true, phone: true, locale: true },
    });
    return created;
  },

  favoriteRefs: async (userId, countryId) => {
    const rows = await db.favorite.findMany({
      where: { userId, property: { countryId, deletedAt: null, status: "PUBLISHED" } },
      select: { property: { select: { ref: true } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => row.property.ref);
  },

  mergeFavorites: async (userId, countryId, refs) => {
    if (refs.length > 0) {
      const properties = await db.property.findMany({
        where: { countryId, ref: { in: refs.map((ref) => ref.toUpperCase()) }, status: "PUBLISHED", deletedAt: null },
        select: { id: true },
      });
      if (properties.length > 0) {
        await db.favorite.createMany({
          data: properties.map((property) => ({ userId, propertyId: property.id })),
          skipDuplicates: true,
        });
      }
    }
    const rows = await db.favorite.findMany({
      where: { userId, property: { countryId, deletedAt: null, status: "PUBLISHED" } },
      select: { property: { select: { ref: true } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => row.property.ref);
  },

  removeFavorite: async (userId, countryId, ref) => {
    const result = await db.favorite.deleteMany({
      where: { userId, property: { countryId, ref: ref.toUpperCase() } },
    });
    return result.count > 0;
  },

  savedSearches: async (userId) => {
    const rows = await db.savedSearch.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, label: true, query: true, createdAt: true },
    });
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      query:
        row.query && typeof row.query === "object" && !Array.isArray(row.query) && "qs" in row.query
          ? String((row.query as { qs?: unknown }).qs ?? "")
          : "",
      createdAt: row.createdAt,
    }));
  },

  addSavedSearch: async (userId, label, query) => {
    const row = await db.savedSearch.create({
      data: { userId, label, query: { qs: query } },
      select: { id: true },
    });
    return { id: row.id };
  },

  removeSavedSearch: async (userId, id) => {
    const result = await db.savedSearch.deleteMany({ where: { id, userId } });
    return result.count > 0;
  },

  inquiryHistory: async (phone) => {
    const rows = await db.inquiry.findMany({
      where: { phone: normalizePhone(phone) },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        replyNote: true,
        repliedAt: true,
        createdAt: true,
        property: { select: { ref: true, streetAddress: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      propertyRef: row.property.ref,
      streetAddress: row.property.streetAddress,
      status: row.status,
      replyNote: row.replyNote,
      repliedAt: row.repliedAt,
      createdAt: row.createdAt,
    }));
  },
});
