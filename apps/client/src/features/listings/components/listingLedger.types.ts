import type { ListingSummary } from "../types";

export type ListingLedgerProps = {
  listings: ListingSummary[];
  selectedRef?: string | null;
  onHover?: (ref: string) => void;
};
