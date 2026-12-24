import { z } from "zod";

// Validated in the server action before a row is written; the same schema reaches the
// OpenAPI document for the Java adapter.
export const inquiryInputSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (2 characters or more).").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d[\d\s-]{8,18}$/, "Enter a phone number we can reach."),
  email: z.union([z.email("Enter a valid email or leave it blank."), z.literal("")]).optional(),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more (10 characters or more).")
    .max(2000),
});

export type InquiryInput = z.infer<typeof inquiryInputSchema>;

export const INQUIRY_STATUSES = ["NEW", "OPENED", "REPLIED", "CLOSED", "SPAM"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export const inquiryStatusSchema = z.enum(INQUIRY_STATUSES);

export const inquiryReplySchema = z.object({
  replyNote: z
    .string()
    .trim()
    .min(2, "Write a short reply note before saving.")
    .max(2000, "Keep the reply note under 2,000 characters."),
});
export type InquiryReplyInput = z.infer<typeof inquiryReplySchema>;
