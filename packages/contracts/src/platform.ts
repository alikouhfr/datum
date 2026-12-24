import { z } from "zod";
import { dealTypeSchema, directionSchema } from "./enums";

export const currencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Currency is a three-letter code like IRT or TRY.");

export const marketAdminInputSchema = z.object({
  currency: currencyCodeSchema,
  currencyLabel: z.string().trim().min(1, "The currency label is required.").max(40, "The label is too long."),
  currencyMinorUnits: z.preprocess(
    (value) => (value === "" || value == null ? undefined : value),
    z.coerce.number({ error: "Minor units is required." }).int().min(0, "Minor units is 0 to 4.").max(4, "Minor units is 0 to 4."),
  ),
  defaultLocale: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(-[A-Za-z]{2,4})?$/, "Locale looks like fa-IR or tr-TR."),
  direction: directionSchema,
  enabledDealTypes: z.array(dealTypeSchema).min(1, "Keep at least one deal type enabled."),
  mapProvider: z
    .string()
    .trim()
    .max(40, "The map provider name is too long.")
    .transform((value) => (value.length > 0 ? value : null))
    .nullable(),
  isActive: z.boolean(),
  position: z.preprocess(
    (value) => (value === "" || value == null ? undefined : value),
    z.coerce.number({ error: "Picker order is required." }).int().min(0, "Picker order is 0 or higher.").max(100, "Picker order is 0 to 100."),
  ),
});
export type MarketAdminInput = z.infer<typeof marketAdminInputSchema>;

export const agencyStatusInputSchema = z.object({ status: z.enum(["PENDING", "VERIFIED", "SUSPENDED"]) });
export type AgencyStatusInput = z.infer<typeof agencyStatusInputSchema>;
