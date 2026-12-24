import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getCore } from "@/shared/lib/core";
import { getMarketByCode } from "@/shared/lib/markets";
import { dealLabel, ogImages, siteUrl } from "@/shared/lib/seo";
import { MarketFooter } from "../../_components/MarketFooter";
import { MarketHeader } from "../../_components/MarketHeader";
import { AgencyBlock } from "./_components/AgencyBlock";
import { InquiryPanel } from "./_components/InquiryPanel";
import { ListingActions } from "./_components/ListingActions";
import { LocationPanel } from "./_components/LocationPanel";
import { ModelRecord } from "./_components/ModelRecord";
import { PropertyHeader } from "./_components/PropertyHeader";
import { PropertySpecs } from "./_components/PropertySpecs";
import { PropertyStage } from "./_components/PropertyStage";
import { loadPropertyData } from "./_lib/propertyData";

export const instant = false;

export const generateMetadata = async ({ params }: PageProps<"/[country]/property/[ref]">): Promise<Metadata> => {
  const { country, ref } = await params;
  const market = await getMarketByCode(country);
  const card = market ? await getCore().property.getByRef(market.id, ref) : null;
  if (!market || !card || card.status !== "PUBLISHED") return { title: "Listing not found", robots: { index: false, follow: false } };
  const title = `${card.streetAddress}, ${card.neighborhood ?? card.districtName}`;
  const description = `${dealLabel(card.dealType)} · ${card.areaM2} m² · ${card.bedrooms} bed · ${card.bathrooms} bath · ${card.districtName}, ${market.name} · ${card.agencyName}`;
  const images = ogImages({ country: market.code, ref: card.ref });
  return {
    title,
    description,
    alternates: { canonical: `/${market.code}/property/${card.ref}` },
    openGraph: { title, description, type: "website", url: `${siteUrl()}/${market.code}/property/${card.ref}`, images },
    twitter: { card: "summary_large_image", title, description, images: [images[0]?.url ?? ""] },
  };
};

const Page = async ({ params }: PageProps<"/[country]/property/[ref]">): Promise<ReactElement> => {
  const { country, ref } = await params;
  const { market, markets, counts, card, pins, metro, stage } = await loadPropertyData(country, ref);

  return (
    <>
      <MarketHeader market={market} markets={markets} active="search" />

      <main className="page flex-1">
        <PropertyHeader market={market} card={card} />
        <ListingActions marketCode={market.code} cardRef={card.ref} />

        <div className="grid gap-8 pt-6 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="flex min-w-0 flex-col gap-8">
            <PropertyStage card={card} stage={stage} />
            <PropertySpecs market={market} card={card} />
            <LocationPanel market={market} card={card} pins={pins} metro={metro} />
          </div>
          <aside className="flex min-w-0 flex-col gap-8">
            <AgencyBlock marketCode={market.code} card={card} />
            <ModelRecord
              card={card}
              authorName={stage?.authorName ?? null}
              processedAt={stage?.processedAt ?? null}
            />
            <InquiryPanel
              agencyName={card.agencyName}
              countryCode={market.code}
              listingRef={card.ref}
              address={card.streetAddress}
            />
          </aside>
        </div>
      </main>

      <MarketFooter market={market} counts={counts} />
    </>
  );
};

export default Page;
