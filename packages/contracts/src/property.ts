import { z } from "zod";
import { countryCodeSchema } from "./country";
import {
  agencyStatusSchema,
  dealTypeSchema,
  listingStatusSchema,
  modelStatusSchema,
  pinAccuracySchema,
} from "./enums";
import type { DealType } from "./enums";

// Amounts travel as decimal strings in DTOs: minor units are BigInt in the database
// and JSON has no BigInt. The Java adapter serialises the same way.
export const minorUnitsSchema = z.string().regex(/^\d+$/);

export const propertyDtoSchema = z.object({
  ref: z.string().regex(/^[A-Z]-\d{4}$/),
  dealType: dealTypeSchema,
  status: listingStatusSchema,
  streetAddress: z.string().min(3).max(240),
  neighborhood: z.string().max(80).nullable(),
  district: z.object({
    name: z.string(),
    number: z.number().int().nullable(),
  }),
  city: z.object({ name: z.string(), slug: z.string() }),
  country: countryCodeSchema,
  areaM2: z.number().positive(),
  bedrooms: z.number().int().nonnegative(),
  bathrooms: z.number().int().nonnegative(),
  floor: z.number().int().nonnegative().nullable(),
  floorsTotal: z.number().int().positive().nullable(),
  builtYear: z.number().int().nullable(),
  currency: z.string().length(3),
  priceAmount: minorUnitsSchema.nullable(),
  depositAmount: minorUnitsSchema.nullable(),
  rentAmount: minorUnitsSchema.nullable(),
  pricePerM2Amount: minorUnitsSchema.nullable(),
  exchangeNote: z.string().nullable(),
  pinAccuracy: pinAccuracySchema,
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  metroName: z.string().nullable(),
  metroWalkMin: z.number().int().nullable(),
  metroDistanceM: z.number().int().nullable(),
  modelStatus: modelStatusSchema.nullable(),
  agency: z.object({
    name: z.string(),
    slug: z.string(),
    status: agencyStatusSchema,
  }),
});

export type PropertyDto = z.infer<typeof propertyDtoSchema>;

export const propertySortSchema = z.enum(["newest", "price-asc", "price-desc", "area-desc", "ppsqm-asc"]);
export type PropertySort = z.infer<typeof propertySortSchema>;

export const propertyFiltersSchema = z.object({
  deal: dealTypeSchema.optional(),
  district: z.string().max(80).optional(),
  q: z.string().max(120).optional(),
  minArea: z.number().nonnegative().optional(),
  maxArea: z.number().nonnegative().optional(),
  minPrice: minorUnitsSchema.optional(),
  maxPrice: minorUnitsSchema.optional(),
  bedrooms: z.number().int().min(0).max(20).optional(),
  model: z.boolean().optional(),
  sort: propertySortSchema.optional(),
});

export type PropertyFilters = z.infer<typeof propertyFiltersSchema>;

// URL query -> filters. Unknown or malformed values are dropped, not thrown, so a
// stale link still renders a page instead of a 400.
export const parsePropertyFilters = (
  input: Record<string, string | string[] | undefined>,
): PropertyFilters => {
  const pick = (key: string): string | undefined => {
    const value = input[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const filters: PropertyFilters = {};
  const deal = pick("deal")?.toUpperCase();
  if (deal && dealTypeSchema.safeParse(deal).success) filters.deal = deal as DealType;
  const district = pick("district")?.trim();
  if (district) filters.district = district.slice(0, 80);
  const q = pick("q")?.trim();
  if (q) filters.q = q.slice(0, 120);
  for (const key of ["minArea", "maxArea", "bedrooms"] as const) {
    const raw = pick(key);
    if (!raw) continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) continue;
    if (key === "bedrooms") {
      if (Number.isInteger(value) && value <= 20) filters.bedrooms = value;
    } else {
      filters[key] = value;
    }
  }
  for (const key of ["minPrice", "maxPrice"] as const) {
    const raw = pick(key);
    if (raw && /^\d+$/.test(raw)) filters[key] = raw;
  }
  const model = pick("model");
  if (model === "1" || model === "true") filters.model = true;
  const sort = pick("sort");
  const parsedSort = propertySortSchema.safeParse(sort);
  if (parsedSort.success) filters.sort = parsedSort.data;
  return filters;
};
