import { describe, expect, it } from "vitest";
import { ERROR_CODES } from "./errors";

describe("error codes", () => {
  it("are unique and use the shared envelope vocabulary", () => {
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length);
    expect(ERROR_CODES).toContain("NOT_FOUND");
    expect(ERROR_CODES).toContain("MODEL_GATE_FAILED");
  });
});
