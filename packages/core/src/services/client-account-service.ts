import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { ClientAccountRepository, ClientInquiryRow, ClientUser, SavedSearchRow } from "../ports/client-account-repository";
import type { SmsProvider } from "../ports/sms-provider";

export type ClientAccountService = {
  requestOtp: (phone: string) => Promise<{ ok: true }>;
  verifyOtp: (phone: string, code: string) => Promise<ClientUser | null>;
  favorites: (userId: string, countryId: string) => Promise<string[]>;
  mergeFavorites: (userId: string, countryId: string, refs: string[]) => Promise<string[]>;
  removeFavorite: (userId: string, countryId: string, ref: string) => Promise<boolean>;
  savedSearches: (userId: string) => Promise<SavedSearchRow[]>;
  addSavedSearch: (userId: string, label: string, query: string) => Promise<{ id: string }>;
  removeSavedSearch: (userId: string, id: string) => Promise<boolean>;
  inquiryHistory: (phone: string) => Promise<ClientInquiryRow[]>;
};

export type ClientAccountServiceOptions = {
  sms: SmsProvider;
  secret: string;
  now?: () => number;
  code?: () => string;
};

const normalizePhone = (phone: string): string => phone.replace(/[\s-]/g, "");
const OTP_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;

export const createClientAccountService = (
  repository: ClientAccountRepository,
  { sms, secret, now = Date.now, code = () => String(randomInt(0, 1_000_000)).padStart(6, "0") }: ClientAccountServiceOptions,
): ClientAccountService => {
  const hashOf = (phone: string, otp: string): string =>
    createHmac("sha256", secret).update(`${normalizePhone(phone)}:${otp}`).digest("hex");

  return {
    requestOtp: async (phone) => {
      const otp = code();
      await repository.createOtp({
        phone,
        codeHash: hashOf(phone, otp),
        expiresAt: new Date(now() + OTP_TTL_MS),
      });
      await sms.send(normalizePhone(phone), `Datum verification code: ${otp}. It expires in 5 minutes.`);
      return { ok: true };
    },

    verifyOtp: async (phone, otp) => {
      const record = await repository.latestOtp(phone);
      if (!record || record.attempts >= MAX_ATTEMPTS || record.expiresAt.getTime() <= now()) return null;
      const expected = Buffer.from(record.codeHash, "hex");
      const actual = Buffer.from(hashOf(phone, otp), "hex");
      if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
        await repository.incrementOtpAttempts(record.id);
        return null;
      }
      await repository.consumeOtp(record.id);
      return repository.findOrCreateClient(phone);
    },

    favorites: (userId, countryId) => repository.favoriteRefs(userId, countryId),
    mergeFavorites: (userId, countryId, refs) => repository.mergeFavorites(userId, countryId, refs),
    removeFavorite: (userId, countryId, ref) => repository.removeFavorite(userId, countryId, ref),
    savedSearches: (userId) => repository.savedSearches(userId),
    addSavedSearch: (userId, label, query) => repository.addSavedSearch(userId, label, query),
    removeSavedSearch: (userId, id) => repository.removeSavedSearch(userId, id),
    inquiryHistory: (phone) => repository.inquiryHistory(phone),
  };
};
