import type { InquiryStatus } from "@datum/contracts";

export const INQUIRY_OPTIONS: Array<{ value: InquiryStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "NEW", label: "New" },
  { value: "OPENED", label: "Opened" },
  { value: "REPLIED", label: "Replied" },
  { value: "CLOSED", label: "Closed" },
  { value: "SPAM", label: "Spam" },
];

export const inquiryLabel = (status: InquiryStatus): string =>
  status === "NEW" ? "New" : status === "OPENED" ? "Opened" : status === "REPLIED" ? "Replied" : status === "CLOSED" ? "Closed" : "Spam";

export const inquiryTone = (status: InquiryStatus): "warn" | "ok" | "danger" | "neutral" => {
  if (status === "NEW") return "warn";
  if (status === "REPLIED") return "ok";
  if (status === "SPAM") return "danger";
  return "neutral";
};

export const parseInquiryFilter = (value: string | undefined): InquiryStatus | undefined => {
  if (value === "NEW" || value === "OPENED" || value === "REPLIED" || value === "CLOSED" || value === "SPAM") return value;
  return undefined;
};
