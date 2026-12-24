import type { DealType, ListingStatus, ModelStatus } from "@datum/contracts";
import type { TagTone } from "@datum/ui";

// Presentation vocabulary shared by the dashboard screens. Values come from the contract
// enums, never from ad-hoc strings in components.
export const DEAL_LABELS: Record<DealType, string> = {
  SALE: "Sale",
  RENT: "Rent",
  PRE_SALE: "Pre-sale",
  EXCHANGE: "Exchange",
};

export const statusLabel = (status: ListingStatus): string => {
  if (status === "PUBLISHED") return "Live";
  if (status === "DRAFT") return "Draft";
  return "Archived";
};

export const statusTone = (status: ListingStatus): TagTone => {
  if (status === "PUBLISHED") return "ok";
  if (status === "DRAFT") return "warn";
  return "muted";
};

export const modelLabel = (status: ModelStatus | null): string => {
  if (status === "READY") return "Ready";
  if (status === "PROCESSING") return "Processing";
  if (status === "FAILED") return "Failed";
  return "No model";
};

export const modelTone = (status: ModelStatus | null): TagTone => {
  if (status === "READY") return "ok";
  if (status === "PROCESSING") return "warn";
  if (status === "FAILED") return "danger";
  return "muted";
};

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatDay = (date: Date): string => dayFormat.format(date);

export const formatLongDay = (date: Date): string => {
  const formatted = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return formatted.replace(",", "");
};

export const roleLabel = (role: string): string => {
  if (role === "AGENCY_ADMIN") return "Agency admin";
  if (role === "PLATFORM_ADMIN") return "Platform admin";
  if (role === "AGENT") return "Agent";
  return "Client";
};
