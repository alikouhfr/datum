export const siteUrl = (): string => (process.env["NEXT_PUBLIC_SITE_URL"] ?? "http://localhost:3100").replace(/\/$/, "");

export const dealLabel = (deal: string): string =>
  deal === "SALE" ? "For sale" : deal === "RENT" ? "For rent" : deal === "PRE_SALE" ? "Pre-sale" : "Exchange";

export const ogImagePath = (params: Record<string, string>): string => {
  const query = new URLSearchParams(params).toString();
  return `/api/og?${query}`;
};

export const ogImages = (params: Record<string, string>): Array<{ url: string; width: number; height: number; alt: string }> => {
  const url = ogImagePath(params);
  return [{ url, width: 1200, height: 630, alt: "Datum listing card" }];
};
