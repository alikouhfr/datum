import { z } from "zod";

export const PHONE_PATTERN = /^\+?\d[\d\s-]{8,18}$/;

export const clientPhoneSchema = z
  .string()
  .trim()
  .regex(PHONE_PATTERN, "Enter a phone number we can reach.");
export type ClientPhoneInput = z.infer<typeof clientPhoneSchema>;

export const otpRequestSchema = z.object({ phone: clientPhoneSchema });
export const otpVerifySchema = z.object({
  phone: clientPhoneSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from the message."),
});
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;

export const savedSearchInputSchema = z.object({
  label: z.string().trim().min(2, "Give the search a short name.").max(120, "Keep the name under 120 characters."),
  query: z.string().trim().max(600, "The search query is too long."),
});
export type SavedSearchInput = z.infer<typeof savedSearchInputSchema>;

export const compareRefsSchema = z
  .string()
  .trim()
  .transform((value) => value.split(",").map((part) => part.trim().toUpperCase()).filter((part) => part.length > 0))
  .pipe(z.array(z.string().regex(/^[A-Z]{1,3}-\d{1,6}$/, "Not a listing ref.")).max(4, "Compare up to four listings at a time."));
