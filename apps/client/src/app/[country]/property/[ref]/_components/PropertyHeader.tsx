import type { ReactElement } from "react";
import { Breadcrumb, DealPrice, Tag } from "@datum/ui";
import { floorLabel } from "@/features/listings";
import { DEAL_LABELS } from "@/shared/lib/dealLabels";
import type { PropertyHeaderProps } from "./propertyHeader.types";

export const PropertyHeader = ({ market, card }: PropertyHeaderProps): ReactElement => {
  const place = card.neighborhood ? `${card.neighborhood}, ${card.districtName}` : card.districtName;
  const floor = floorLabel(card);
  const meta = [place, card.cityName, `${card.areaM2} m²`, floor, `${card.bedrooms} bed`, `${card.bathrooms} bath`].filter(
    (item): item is string => Boolean(item),
  );

  return (
    <section className="pt-8 pb-2">
      <Breadcrumb
        items={[
          { label: market.name, href: `/${market.code}` },
          { label: "Search", href: `/${market.code}/search` },
          { label: card.ref },
        ]}
      />
      <div className="mt-6 flex flex-wrap items-start justify-between gap-6 border-t border-ink pt-4">
        <div className="min-w-0">
          <p className="label m-0">
            {DEAL_LABELS[card.dealType]} · {card.ref}
          </p>
          <h1 className="d2 mt-2 max-w-[24ch]">{card.streetAddress}</h1>
          <p className="small mt-2 flex flex-wrap gap-x-2 gap-y-1">
            {meta.map((item, index) => (
              <span key={item} className="whitespace-nowrap">
                {item}
                {index < meta.length - 1 ? (
                  <span aria-hidden className="ms-1.5 text-ink-3">
                    ·
                  </span>
                ) : null}
              </span>
            ))}
          </p>
        </div>
        <DealPrice
          size="lg"
          className="min-w-0 max-w-full min-[961px]:shrink-0"
          dealType={card.dealType}
          priceAmount={card.priceAmount}
          pricePerM2Amount={card.pricePerM2Amount}
          depositAmount={card.depositAmount}
          rentAmount={card.rentAmount}
          exchangeNote={card.exchangeNote}
          money={{ minorUnits: market.currencyMinorUnits, label: market.currencyLabel }}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Tag
          tone={
            card.modelStatus === "READY"
              ? "ok"
              : card.modelStatus === "PROCESSING"
                ? "warn"
                : card.modelStatus === "FAILED"
                  ? "danger"
                  : "muted"
          }
        >
          {card.modelStatus === "READY"
            ? "3D model ready"
            : card.modelStatus === "PROCESSING"
              ? "Model processing"
              : card.modelStatus === "FAILED"
                ? "Model failed"
                : "No model"}
        </Tag>
        {card.agencyStatus === "VERIFIED" ? <Tag tone="ok">Verified agency</Tag> : null}
      </div>
    </section>
  );
};
