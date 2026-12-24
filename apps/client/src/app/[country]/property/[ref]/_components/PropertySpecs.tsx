import type { ReactElement } from "react";
import { KV, Money } from "@datum/ui";
import type { PropertySpecsProps } from "./propertySpecs.types";

export const PropertySpecs = ({ market, card }: PropertySpecsProps): ReactElement => {
  const money = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };
  const spaces = (count: number, one: string, many: string): string =>
    count > 0 ? `${count} ${count === 1 ? one : many}` : "None";

  return (
    <div>
      <p className="label mb-3">The record</p>
      <KV
        items={[
          { label: "Area", value: `${card.areaM2} m²`, mono: true },
          { label: "Bedrooms / bathrooms", value: `${card.bedrooms} / ${card.bathrooms}`, mono: true },
          {
            label: "Floor",
            value: card.floor != null && card.floorsTotal != null ? `${card.floor} of ${card.floorsTotal}` : "—",
            mono: true,
          },
          { label: "Built", value: card.builtYear ? String(card.builtYear) : "—", mono: true },
          { label: "Parking", value: spaces(card.parking, "space", "spaces") },
          { label: "Storage", value: spaces(card.storage, "room", "rooms") },
          { label: "Facing", value: card.facing ?? "—" },
          {
            label: "Monthly service charge",
            value: card.serviceChargeAmount != null ? <Money amount={card.serviceChargeAmount} {...money} /> : "—",
          },
          {
            label: "Price per m²",
            value:
              card.pricePerM2Amount != null ? (
                <>
                  <Money amount={card.pricePerM2Amount} {...money} /> / m²
                </>
              ) : (
                "—"
              ),
          },
        ]}
      />
    </div>
  );
};
