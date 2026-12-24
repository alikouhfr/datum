import type { ReactElement } from "react";
import { SiteHeader } from "@datum/ui";
import { MarketPicker } from "@/features/market";
import type { MarketHeaderProps } from "./marketHeader.types";

// Shared site header for every route under /{country}: nav, system sheet, market picker.
export const MarketHeader = ({ market, markets, active }: MarketHeaderProps): ReactElement => {
  const picker = <MarketPicker markets={markets} current={market.code} />;
  return (
    <SiteHeader
      links={[
        { label: "Overview", href: `/${market.code}`, active: active === "overview" },
        { label: "Search", href: `/${market.code}/search`, active: active === "search" },
        { label: "System sheet", href: "/style" },
      ]}
      right={picker}
      mobileExtra={<MarketPicker markets={markets} current={market.code} />}
    />
  );
};
