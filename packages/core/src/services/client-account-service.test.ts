import { describe, expect, it } from "vitest";
import { createClientAccountService } from "./client-account-service";
import type { ClientAccountRepository, ClientOtpRecord } from "../ports/client-account-repository";

const harness = () => {
  let otp: (ClientOtpRecord & { consumed?: boolean }) | null = null;
  let consumed = false;
  const sent: Array<{ phone: string; message: string }> = [];
  const repository: ClientAccountRepository = {
    createOtp: async ({ codeHash, expiresAt }) => {
      otp = { id: "otp-1", codeHash, attempts: 0, expiresAt };
      consumed = false;
    },
    latestOtp: async () => (consumed || !otp ? null : otp),
    incrementOtpAttempts: async () => {
      if (otp) otp.attempts += 1;
    },
    consumeOtp: async () => {
      consumed = true;
    },
    findOrCreateClient: async (phone) => ({ id: "user-1", name: "Buyer 0000", email: "x@phone.datum.local", phone, locale: "fa-IR" }),
    favoriteRefs: async () => [],
    mergeFavorites: async () => [],
    removeFavorite: async () => false,
    savedSearches: async () => [],
    addSavedSearch: async () => ({ id: "saved-1" }),
    removeSavedSearch: async () => false,
    inquiryHistory: async () => [],
  };
  return { repository, sent };
};

describe("client account OTP", () => {
  it("requests a code, sends it through the SMS provider and consumes it once", async () => {
    const { repository, sent } = harness();
    let clock = 1_000;
    const service = createClientAccountService(repository, {
      secret: "test-secret",
      now: () => clock,
      code: () => "123456",
      sms: { send: async (phone, message) => void sent.push({ phone, message }) },
    });
    await service.requestOtp("+98 912 000 0000");
    expect(sent[0]?.phone).toBe("+989120000000");
    expect(sent[0]?.message).toContain("123456");
    await expect(service.verifyOtp("+98 912 000 0000", "000000")).resolves.toBeNull();
    await expect(service.verifyOtp("+98 912 000 0000", "123456")).resolves.toMatchObject({ id: "user-1" });
    await expect(service.verifyOtp("+98 912 000 0000", "123456")).resolves.toBeNull();
    clock = 1_000 + 6 * 60_000;
  });

  it("rejects an expired code", async () => {
    const { repository, sent } = harness();
    let clock = 1_000;
    const service = createClientAccountService(repository, {
      secret: "test-secret",
      now: () => clock,
      code: () => "654321",
      sms: { send: async (phone, message) => void sent.push({ phone, message }) },
    });
    await service.requestOtp("09120000000");
    clock += 6 * 60_000;
    await expect(service.verifyOtp("09120000000", "654321")).resolves.toBeNull();
  });
});
