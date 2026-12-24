import type { ReactElement } from "react";
import NextLink from "next/link";
import { DealPrice, Tag, buttonClass } from "@datum/ui";
import type { FeaturedListingProps } from "./featuredListing.types";

// Featured listing with the stage frame drawn at its final 16/10 ratio. The live viewer
// mounts on the listing's own property page; this cover states the model facts from the row.
export const FeaturedListing = ({ market, card, summary }: FeaturedListingProps): ReactElement => {
  const sizeMb = card.modelSizeBytes != null ? (card.modelSizeBytes / 1_048_576).toFixed(1) : null;
  const tris = card.modelTriangles != null ? card.modelTriangles.toLocaleString("en-US") : null;

  return (
    <section aria-labelledby="featured-h" className="pt-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
        <p className="label m-0">Featured listing</p>
        <p className="small m-0">A published listing with a model on file</p>
      </div>
      <div className="grid gap-6 min-[961px]:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="flex aspect-[16/10] flex-col justify-between rounded-field border border-ink bg-stage p-5 text-stage-text">
          <div className="flex items-start justify-between gap-4">
            <p className="label m-0 text-stage-muted">Stage placeholder</p>
            <Tag tone="accent">{card.ref}</Tag>
          </div>
          <div>
            <p className="data-xl m-0">{card.modelLevelsCount ?? "—"} levels</p>
            <p className="small m-0 mt-1 text-stage-muted">
              {[tris ? `${tris} triangles` : null, card.modelFileName, sizeMb ? `${sizeMb} MB` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <p className="small m-0 text-stage-muted">
            The cut-by-floor viewer opens from the listing page.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-6">
          <div>
            <h2 id="featured-h" className="d2 m-0 max-w-[20ch]">
              {card.streetAddress}
            </h2>
            <p className="small mt-2">
              {summary.sub} · {summary.area}
            </p>
          </div>
          <div>
            <DealPrice
              size="md"
              dealType={card.dealType}
              priceAmount={card.priceAmount}
              pricePerM2Amount={card.pricePerM2Amount}
              depositAmount={card.depositAmount}
              rentAmount={card.rentAmount}
              exchangeNote={card.exchangeNote}
              money={{ minorUnits: market.currencyMinorUnits, label: market.currencyLabel }}
            />
            <NextLink href={summary.href} className={buttonClass({ variant: "primary", className: "mt-5" })}>
              Open the listing
            </NextLink>
          </div>
        </div>
      </div>
    </section>
  );
};
