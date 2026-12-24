import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMarketByCode } from "@/shared/lib/markets";

export const generateMetadata = async ({ params }: LayoutProps<"/[country]">): Promise<Metadata> => {
  const { country } = await params;
  const market = await getMarketByCode(country);
  if (!market) return {};
  return {
    title: { default: `${market.name} property — Datum`, template: "%s · Datum" },
    description: `Property in ${market.name} on Datum: measured listings in ${market.currencyLabel}, a 3D model you can cut by floor, and the pin at the entrance.`,
    alternates: { canonical: `/${market.code}` },
  };
};

// Every market route sits under /{country}. Unknown or inactive codes are a 404.
// Text direction follows the UI language, not the market: the copy is English (LTR)
// until the Persian pass in Phase 7, when `fa` brings RTL and Vazirmatn.
export const instant = false;

const MarketLayout = async ({ children, params }: LayoutProps<"/[country]">) => {
  const { country } = await params;
  const market = await getMarketByCode(country);
  if (!market) notFound();

  return (
    <div lang="en" dir="ltr" data-market={market.code} className="flex flex-1 flex-col">
      {children}
    </div>
  );
};

export default MarketLayout;
