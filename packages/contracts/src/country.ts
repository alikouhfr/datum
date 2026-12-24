import { z } from "zod";
import { dealTypeSchema, directionSchema } from "./enums";

export const countryCodeSchema = z
  .string()
  .regex(/^[a-z]{2}$/, "lower-case ISO 3166-1 alpha-2 country code");

export const countrySchema = z.object({
  code: countryCodeSchema,
  name: z.string().min(1).max(80),
  currency: z.string().regex(/^[A-Z]{3}$/, "upper-case ISO 4217 code"),
  currencyLabel: z.string().min(1).max(40),
  currencyMinorUnits: z.number().int().min(0).max(3),
  defaultLocale: z.string().min(2).max(10),
  direction: directionSchema,
  enabledDealTypes: z.array(dealTypeSchema).min(1).max(4),
  mapProvider: z.string().max(40).nullable(),
  isActive: z.boolean(),
  position: z.number().int().min(0),
});

export type CountryConfig = z.infer<typeof countrySchema>;
