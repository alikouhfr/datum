import type { z } from "zod";
import { majorToMinorText } from "@datum/contracts";
import type { ListingActionState } from "./listingAction.types";

export const EMPTY_LISTING_STATE: ListingActionState = { ok: false, message: null, fieldErrors: {} };

export const fieldText = (formData: FormData, key: string): string => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

export const zodFieldErrors = (error: z.ZodError): ListingActionState => {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  const first = Object.values(fieldErrors)[0];
  return { ok: false, message: first ?? "Check the highlighted fields.", fieldErrors };
};

export const actionError = (message: string): ListingActionState => ({
  ok: false,
  message,
  fieldErrors: {},
});

export type AmountField = {
  value: string | null;
  invalid: boolean;
};

// Major-unit form text ("17,800,000") to minor-unit digits for the pricing schema.
export const parseAmountField = (raw: string, minorUnits: number): AmountField => {
  const trimmed = raw.trim();
  if (trimmed === "") return { value: null, invalid: false };
  const minor = majorToMinorText(trimmed, minorUnits);
  if (minor === null) return { value: null, invalid: true };
  return { value: minor, invalid: false };
};
