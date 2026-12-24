import type { ReactElement } from "react";
import { Money, RecordList, Tag } from "@datum/ui";
import { DEAL_LABELS, DEAL_ORDER } from "@/shared/lib/dealLabels";
import type { MarketRecordPanelProps } from "./marketRecordPanel.types";

export const MarketRecordPanel = ({ market, counts }: MarketRecordPanelProps): ReactElement => {
  const sampleAmount = market.currencyMinorUnits === 0 ? 17_800_000_000 : 125_000_000;
  const deals = DEAL_ORDER.filter((deal) => market.enabledDealTypes.includes(deal));

  return (
    <div>
      <p className="label mb-3">Market record</p>
      <RecordList
        items={[
          { label: "Country", value: `${market.name} · ${market.code.toUpperCase()}` },
          {
            label: "Currency",
            value: `${market.currency === market.currencyLabel ? market.currency : `${market.currency} · ${market.currencyLabel}`} · ${market.currencyMinorUnits} decimals`,
            mono: true,
          },
          {
            label: "Default locale",
            value: `${market.defaultLocale} · ${market.direction === "RTL" ? "right to left" : "left to right"}`,
            mono: true,
          },
          {
            label: "Format example",
            value: (
              <Money
                amount={sampleAmount}
                minorUnits={market.currencyMinorUnits}
                label={market.currencyLabel}
              />
            ),
          },
          {
            label: "Inventory",
            value: `${counts.published} published · ${counts.total} total`,
            mono: true,
          },
        ]}
      />
      <p className="label mt-4 mb-2">Enabled deal types</p>
      <div className="flex flex-wrap gap-2">
        {deals.map((deal) => (
          <Tag key={deal} tone={deal === "EXCHANGE" ? "accent" : "neutral"}>
            {DEAL_LABELS[deal]}
          </Tag>
        ))}
      </div>
    </div>
  );
};
