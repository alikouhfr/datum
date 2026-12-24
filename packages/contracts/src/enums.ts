import { z } from "zod";

export const dealTypeSchema = z.enum(["SALE", "RENT", "PRE_SALE", "EXCHANGE"]);
export const directionSchema = z.enum(["LTR", "RTL"]);
export const listingStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const pinAccuracySchema = z.enum(["EXACT", "APPROXIMATE"]);
export const modelStatusSchema = z.enum(["MISSING", "PROCESSING", "READY", "FAILED"]);
export const agencyStatusSchema = z.enum(["PENDING", "VERIFIED", "SUSPENDED"]);
export const userRoleSchema = z.enum(["PLATFORM_ADMIN", "AGENCY_ADMIN", "AGENT", "CLIENT"]);

export type DealType = z.infer<typeof dealTypeSchema>;
export type Direction = z.infer<typeof directionSchema>;
export type ListingStatus = z.infer<typeof listingStatusSchema>;
export type PinAccuracy = z.infer<typeof pinAccuracySchema>;
export type ModelStatus = z.infer<typeof modelStatusSchema>;
export type AgencyStatus = z.infer<typeof agencyStatusSchema>;
export type UserRole = z.infer<typeof userRoleSchema>;
