import { describe, expect, it } from "vitest";
import { inquiryInputSchema } from "./inquiry";

const valid = {
  name: "Sahar M.",
  phone: "+989120000101",
  email: "",
  message: "Is the model cut by floor available for the third storey?",
};

describe("inquiryInputSchema", () => {
  it("accepts a filled inquiry with a blank email", () => {
    expect(inquiryInputSchema.parse(valid).phone).toBe("+989120000101");
  });

  it("accepts a valid email and an absent email", () => {
    expect(inquiryInputSchema.safeParse({ ...valid, email: "sahar@example.com" }).success).toBe(true);
    const withoutEmail = { name: valid.name, phone: valid.phone, message: valid.message };
    expect(inquiryInputSchema.safeParse(withoutEmail).success).toBe(true);
  });

  it("rejects a short name, a bad phone and a short message with messages a form can show", () => {
    const result = inquiryInputSchema.safeParse({ ...valid, name: "S", phone: "12345", message: "hi" });
    expect(result.success).toBe(false);
    if (result.success) return;
    const messages = result.error.issues.map((issue) => issue.message);
    expect(messages).toContain("Enter your name (2 characters or more).");
    expect(messages).toContain("Enter a phone number we can reach.");
    expect(messages).toContain("Tell us a little more (10 characters or more).");
  });

  it("trims before measuring", () => {
    const parsed = inquiryInputSchema.parse({ ...valid, name: "  Sahar M.  ", message: "   " + valid.message + "   " });
    expect(parsed.name).toBe("Sahar M.");
  });
});
