import { z } from "zod";
import { dealTypeSchema, pinAccuracySchema } from "./enums";
import { minorUnitsSchema } from "./property";

// Listing editor inputs (Phase 5). FormData strings arrive as-is: optional text fields
// normalise empty/whitespace to undefined, numeric fields coerce empty to undefined, and
// optional() sits at the END of every chain (a transform-then-optional rejects a missing key).

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .transform((value) => (value.length > 0 ? value : undefined))
    .optional();

// Optional numeric fields accept "", undefined or a numeric string; optional() must stay
// at the END of the chain, and an empty string is mapped to undefined after parsing.
const optionalInt = (min: number, max: number, label: string) =>
  z
    .union([
      z.literal(""),
      z.undefined(),
      z.coerce
        .number()
        .int(`${label} must be a whole number.`)
        .min(min, `${label} is too small.`)
        .max(max, `${label} is too large.`),
    ])
    .transform((value) => (value === "" ? undefined : value))
    .optional();

const requiredInt = (min: number, max: number, label: string) =>
  z.preprocess(
    (value) => (value === "" || value == null ? undefined : value),
    z.coerce
      .number({ error: `${label} is required.` })
      .int(`${label} must be a whole number.`)
      .min(min, `${label} is too small.`)
      .max(max, `${label} is too large.`),
  );

const requiredNumber = (min: number, max: number, label: string) =>
  z.preprocess(
    (value) => (value === "" || value == null ? undefined : value),
    z.coerce
      .number({ error: `${label} is required.` })
      .min(min, `${label} is too small.`)
      .max(max, `${label} is too large.`),
  );

export const listingBasicsInputSchema = z.object({
  streetAddress: z
    .string()
    .trim()
    .min(3, "Street address needs at least 3 characters.")
    .max(240, "Street address is too long."),
  neighborhood: optionalText(80, "Neighborhood"),
  unitLabel: optionalText(60, "Unit label"),
  postalCode: optionalText(20, "Postal code"),
  dealType: dealTypeSchema,
});
export type ListingBasicsInput = z.infer<typeof listingBasicsInputSchema>;

export const listingLocationInputSchema = z.object({
  districtId: z.string().uuid("Choose a district."),
  latitude: requiredNumber(-90, 90, "Latitude"),
  longitude: requiredNumber(-180, 180, "Longitude"),
  pinAccuracy: pinAccuracySchema,
  metroName: optionalText(80, "Metro station"),
  metroWalkMin: optionalInt(0, 240, "Walk minutes"),
  metroDistanceM: optionalInt(0, 120_000, "Metro distance"),
});
export type ListingLocationInput = z.infer<typeof listingLocationInputSchema>;

export const listingSpecsInputSchema = z
  .object({
    areaM2: requiredNumber(1, 100_000, "Area"),
    bedrooms: requiredInt(0, 50, "Bedrooms"),
    bathrooms: requiredInt(0, 50, "Bathrooms"),
    floor: optionalInt(0, 300, "Floor"),
    floorsTotal: optionalInt(1, 300, "Total floors"),
    builtYear: optionalInt(1800, 2100, "Built year"),
    parking: requiredInt(0, 100, "Parking spaces"),
    storage: requiredInt(0, 100, "Storage rooms"),
    facing: optionalText(20, "Facing"),
  })
  .superRefine((value, context) => {
    if (value.floor != null && value.floorsTotal != null && value.floor > value.floorsTotal) {
      context.addIssue({
        code: "custom",
        path: ["floor"],
        message: "The floor cannot be above the total number of floors.",
      });
    }
  });
export type ListingSpecsInput = z.infer<typeof listingSpecsInputSchema>;

// Pricing arrives as minor-unit digit strings (already converted from major input with
// majorToMinorText in the action) or null when the field is irrelevant to the deal type.
export const listingPricingInputSchema = z
  .object({
    dealType: dealTypeSchema,
    priceAmount: minorUnitsSchema.nullable(),
    depositAmount: minorUnitsSchema.nullable(),
    rentAmount: minorUnitsSchema.nullable(),
    serviceChargeAmount: minorUnitsSchema.nullable(),
    exchangeNote: z
      .string()
      .trim()
      .max(1200, "The exchange note is too long.")
      .nullable(),
  })
  .superRefine((value, context) => {
    const isZero = (amount: string | null): boolean => amount === null || /^0+$/.test(amount);
    if (value.dealType === "SALE" || value.dealType === "PRE_SALE") {
      if (isZero(value.priceAmount)) {
        context.addIssue({ code: "custom", path: ["priceAmount"], message: "A sale price is required." });
      }
    }
    if (value.dealType === "RENT") {
      if (isZero(value.depositAmount)) {
        context.addIssue({
          code: "custom",
          path: ["depositAmount"],
          message: "A deposit is required (the full deposit when there is no monthly rent).",
        });
      }
    }
    if (value.dealType === "EXCHANGE" && (value.exchangeNote ?? "").length < 3) {
      context.addIssue({
        code: "custom",
        path: ["exchangeNote"],
        message: "Describe what the owner will accept in exchange.",
      });
    }
  });
export type ListingPricingInput = z.infer<typeof listingPricingInputSchema>;

export const inventoryFilterSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  deal: dealTypeSchema.optional(),
  district: z.string().max(80).optional(),
  q: z.string().max(120).optional(),
});
export type InventoryFilters = z.infer<typeof inventoryFilterSchema>;

export const parseInventoryFilters = (
  input: Record<string, string | string[] | undefined>,
): InventoryFilters => {
  const pick = (key: string): string | undefined => {
    const value = input[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const filters: InventoryFilters = {};
  const status = pick("status")?.toUpperCase();
  if (status && ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(status)) {
    filters.status = status as NonNullable<InventoryFilters["status"]>;
  }
  const deal = pick("deal")?.toUpperCase();
  const parsedDeal = dealTypeSchema.safeParse(deal);
  if (parsedDeal.success) filters.deal = parsedDeal.data;
  const district = pick("district")?.trim();
  if (district) filters.district = district.slice(0, 80);
  const q = pick("q")?.trim();
  if (q) filters.q = q.slice(0, 120);
  return filters;
};
