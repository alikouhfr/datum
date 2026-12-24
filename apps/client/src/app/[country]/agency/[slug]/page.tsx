import type { Metadata } from "next";
import type { ReactElement } from "react";
import NextLink from "next/link";
import { getCore } from "@/shared/lib/core";
import { getMarketByCode } from "@/shared/lib/markets";
import { ogImages } from "@/shared/lib/seo";
import { EmptyState, buttonClass } from "@datum/ui";
import { ListingLedger } from "@/features/listings";
import { MarketFooter } from "../../_components/MarketFooter";
import { MarketHeader } from "../../_components/MarketHeader";
import { AgencyHeader } from "./_components/AgencyHeader";
import { loadAgencyData } from "./_lib/agencyData";

export const instant = false;

export const generateMetadata = async ({ params }: PageProps<"/[country]/agency/[slug]">): Promise<Metadata> => {
  const { country, slug } = await params;
  const market = await getMarketByCode(country);
  const agency = await getCore().agency.findBySlug(slug);
  if (!market || !agency || agency.countryId !== market.id) return { title: "Agency not found", robots: { index: false, follow: false } };
  const title = `${agency.name} — estate agency in ${market.name}`;
  const description = `${agency.name}${agency.status === "VERIFIED" ? ", verified" : ""} on Datum: published listings in ${market.name}, measured and model-ready.`;
  const images = ogImages({ country: market.code, agency: agency.slug });
  return {
    title,
    description,
    alternates: { canonical: `/${market.code}/agency/${agency.slug}` },
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images: [images[0]?.url ?? ""] },
  };
};

const Page = async ({ params }: PageProps<"/[country]/agency/[slug]">): Promise<ReactElement> => {
  const { country, slug } = await params;
  const { market, markets, counts, agency, listings } = await loadAgencyData(country, slug);

  return (
    <>
      <MarketHeader market={market} markets={markets} />

      <main className="page flex-1">
        <AgencyHeader marketCode={market.code} marketName={market.name} agency={agency} />

        <section className="pt-4">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
            <h2 className="m-0 text-[20px] tracking-[-0.01em] [font-stretch:106%] [font-weight:600]">
              Published listings
            </h2>
            <p className="small m-0">
              {listings.length} {listings.length === 1 ? "listing" : "listings"} in {market.name}
            </p>
          </div>

          {listings.length > 0 ? (
            <ListingLedger listings={listings} />
          ) : (
            <EmptyState
              title={`${agency.name} has no published listings in ${market.name} yet`}
              action={
                <NextLink href={`/${market.code}/search`} className={buttonClass({ size: "sm" })}>
                  Search {market.name}
                </NextLink>
              }
            >
              This agency is on the record, but nothing is published under it in this market right now.
            </EmptyState>
          )}
        </section>
      </main>

      <MarketFooter market={market} counts={counts} />
    </>
  );
};

export default Page;
