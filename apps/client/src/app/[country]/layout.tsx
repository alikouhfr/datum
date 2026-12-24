import { notFound } from "next/navigation";
import { getMarketByCode } from "@/shared/lib/markets";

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
