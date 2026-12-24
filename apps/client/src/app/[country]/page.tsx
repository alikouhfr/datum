import type { Metadata } from "next";
import type { ReactElement } from "react";
import NextLink from "next/link";
import { getCore } from "@/shared/lib/core";
import { getMarketByCode, listMarkets } from "@/shared/lib/markets";
import { ogImages, siteUrl } from "@/shared/lib/seo";
import { EmptyState, buttonClass } from "@datum/ui";
import { ListingLedger } from "@/features/listings";
import { MarketFooter } from "./_components/MarketFooter";
import { MarketHeader } from "./_components/MarketHeader";
import { FeaturedListing } from "./_components/FeaturedListing";
import { HomeHero } from "./_components/HomeHero";
import { MarketRecordPanel } from "./_components/MarketRecordPanel";
import { loadHomeData } from "./_lib/homeData";

export const instant = false;

export const generateMetadata = async ({ params }: PageProps<"/[country]">): Promise<Metadata> => {
  const { country } = await params;
  const market = await getMarketByCode(country);
  if (!market) return {};
  const counts = await getCore().property.counts(market.id);
  const title = `Property in ${market.name}`;
  const description = `${counts.published} published listings in ${market.name}, priced in ${market.currencyLabel}: measured areas, cut-by-floor 3D models and entrance pins.`;
  return {
    title,
    description,
    alternates: { canonical: `/${market.code}` },
    openGraph: { title, description, url: `${siteUrl()}/${market.code}`, type: "website", images: ogImages({ country: market.code }) },
    twitter: { card: "summary_large_image", title, description, images: [ogImages({ country: market.code })[0]?.url ?? ""] },
  };
};

const Page = async ({ params }: PageProps<"/[country]">): Promise<ReactElement> => {
  const { country } = await params;
  const { market, markets, counts, latest, featured, featuredSummary } = await loadHomeData(country);
  const hasListings = counts.published > 0;

  return (
    <>
      <MarketHeader market={market} markets={markets} active="overview" />

      <main className="page flex-1">
        <HomeHero market={market} published={counts.published} />

        {featured && featuredSummary ? (
          <FeaturedListing market={market} card={featured} summary={featuredSummary} />
        ) : null}

        <section id="latest" className="pt-10">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
            <h2 className="m-0 text-[20px] tracking-[-0.01em] [font-stretch:106%] [font-weight:600]">
              Latest listings
            </h2>
            <p className="small m-0">
              {hasListings ? `The ${latest.length} newest published listings` : "Nothing published in this market yet"}
            </p>
          </div>

          {hasListings ? (
            <>
              <ListingLedger listings={latest} />
              <p className="mt-6">
                <NextLink href={`/${market.code}/search`} className={buttonClass({ size: "sm" })}>
                  Search all {counts.published} listings
                </NextLink>
              </p>
            </>
          ) : (
            <EmptyState
              title={`No published listings in ${market.name} yet`}
              action={
                market.code !== "ir" ? (
                  <NextLink href="/ir" className={buttonClass({ size: "sm" })}>
                    Open Iran
                  </NextLink>
                ) : undefined
              }
            >
              Nothing is published in {market.name} yet. The inventory lives in Iran for now, so
              switching back shows the record.
            </EmptyState>
          )}
        </section>

        <section className="grid gap-8 pt-12 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <p className="label mb-3">How to read a listing</p>
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              <li className="border-t border-line pt-3 text-[14px]">
                <b className="[font-weight:560]">Deal price follows the deal type.</b> A rent shows the
                deposit first, then the monthly — or “No monthly payment” for a full deposit.
              </li>
              <li className="border-t border-line pt-3 text-[14px]">
                <b className="[font-weight:560]">Exchange shows the cash difference</b> and never a price
                per m², because there is no sale price to divide.
              </li>
              <li className="border-t border-line pt-3 text-[14px]">
                <b className="[font-weight:560]">Model state is printed on the record</b> — ready,
                processing, failed, or not uploaded — before you rely on it.
              </li>
            </ol>
          </div>
          <MarketRecordPanel market={market} counts={counts} />
        </section>
      </main>

      <MarketFooter market={market} counts={counts} />
    </>
  );
};

export default Page;
