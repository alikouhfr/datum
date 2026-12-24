import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimit";

describe("rate limiter", () => {
  it("allows up to max attempts inside the window and blocks the next one", () => {
    const clock = 1_000;
    const limiter = createRateLimiter({ windowMs: 60_000, max: 3, now: () => clock });
    expect(limiter.take("phone-a")).toBe(true);
    expect(limiter.take("phone-a")).toBe(true);
    expect(limiter.take("phone-a")).toBe(true);
    expect(limiter.take("phone-a")).toBe(false);
    expect(limiter.take("phone-b")).toBe(true);
  });

  it("frees the slot after the window slides past the oldest attempt", () => {
    let clock = 0;
    const limiter = createRateLimiter({ windowMs: 1_000, max: 1, now: () => clock });
    expect(limiter.take("k")).toBe(true);
    clock = 600;
    expect(limiter.take("k")).toBe(false);
    clock = 1_001;
    expect(limiter.take("k")).toBe(true);
  });
});
