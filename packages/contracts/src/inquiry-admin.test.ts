import { describe, expect, it } from "vitest";
import { INQUIRY_STATUSES, inquiryReplySchema, inquiryStatusSchema } from "./inquiry";

describe("inquiry admin inputs", () => {
  it("accepts the five statuses and rejects anything else", () => {
    expect(INQUIRY_STATUSES).toEqual(["NEW", "OPENED", "REPLIED", "CLOSED", "SPAM"]);
    expect(inquiryStatusSchema.parse("REPLIED")).toBe("REPLIED");
    expect(inquiryStatusSchema.safeParse("ARCHIVED").success).toBe(false);
  });

  it("trims reply notes and enforces 2 to 2000 characters", () => {
    expect(inquiryReplySchema.parse({ replyNote: "  Called, viewing Saturday.  " })).toEqual({
      replyNote: "Called, viewing Saturday.",
    });
    expect(inquiryReplySchema.safeParse({ replyNote: " " }).success).toBe(false);
    expect(inquiryReplySchema.safeParse({ replyNote: "x".repeat(2001) }).success).toBe(false);
  });
});
