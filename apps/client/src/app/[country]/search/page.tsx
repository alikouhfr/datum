import type { Metadata } from "next";
import type { ReactElement } from "react";
import NextLink from "next/link";
import { getMarketByCode } from "@/shared/lib/markets";
import { ogImages } from "@/shared/lib/seo";
import { EmptyState, buttonClass } from "@datum/ui";
import { MarketFooter } from "../_components/MarketFooter";
import { MarketHeader } from "../_components/MarketHeader";
import { getClientSession } from "@/shared/lib/clientSession";
import { SaveSearchForm } from "./_components/SaveSearchForm";
import { SearchControls } from "./_components/SearchControls";
import { SearchExplorer } from "./_components/SearchExplorer";
import { loadSearchData } from "./_lib/searchData";

export const instant = false;

export const generateMetadata = async ({ params }: PageProps<"/[country]/search">): Promise<Metadata> => {
  const { country } = await params;
  const market = await getMarketByCode(country);
  if (!market) return {};
  const title = `Search property in ${market.name}`;
  const description = `Filter ${market.name} listings by deal type, district, area, price and 3D model, with the results and the map in step.`;
  return {
    title,
    description,
    alternates: { canonical: `/${market.code}/search` },
    openGraph: { title, description, images: ogImages({ country: market.code }) },
    twitter: { card: "summary_large_image", title, description, images: [ogImages({ country: market.code })[0]?.url ?? ""] },
  };
};

const Page = async ({ params, searchParams }: PageProps<"/[country]/search">): Promise<ReactElement> => {
  const [{ country }, raw] = await Promise.all([params, searchParams]);
  const data = await loadSearchData(country, raw);
  const clientSession = await getClientSession();
  const queryParams = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    const single = Array.isArray(value) ? value[0] : value;
    if (typeof single === "string" && single.length > 0) queryParams.set(key, single);
  }
  const queryString = queryParams.toString();
  const { market, markets, filters, counts, listings, pins, districts, dealOptions, sortOptions, priceMajor, hasActiveFilters } = data;
  const money = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };

  return (
    <>
      <MarketHeader market={market} markets={markets} active="search" />

      <main className="page flex-1">
        <section className="pt-14 pb-6">
          <p className="label">Search · {market.name}</p>
          <h1 className="d2 mt-2">Find by what is measured.</h1>
          <p className="lead mt-3">
            {counts.published === 0
              ? `${market.name} has no published listings yet.`
              : `${listings.length} of ${counts.published} published listings match.`}
          </p>
        </section>

        {clientSession ? <SaveSearchForm country={country} query={queryString} /> : null}

        {counts.published > 0 ? (
          <SearchControls
            marketCode={market.code}
            currencyLabel={money.label}
            minorUnits={money.minorUnits}
            filters={filters}
            districts={districts}
            dealOptions={dealOptions}
            sortOptions={sortOptions}
            priceMajor={priceMajor}
            hasActiveFilters={hasActiveFilters}
          />
        ) : null}

        {counts.published === 0 ? (
          <div className="pt-4">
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
              Nothing is published in {market.name} yet. The inventory lives in Iran for now.
            </EmptyState>
          </div>
        ) : listings.length === 0 ? (
          <div className="pt-4">
            <EmptyState
              title="No listings match these filters."
              action={
                <NextLink href={`/${market.code}/search`} className={buttonClass({ size: "sm" })}>
                  Clear filters
                </NextLink>
              }
            >
              Loosen a filter or clear them all to see the full inventory.
            </EmptyState>
          </div>
        ) : (
          <SearchExplorer listings={listings} pins={pins} marketName={market.name} />
        )}
      </main>

      <MarketFooter market={market} counts={counts} />
    </>
  );
};

export default Page;
