import type { Metadata } from "next";
import type { ReactElement } from "react";
import Link from "next/link";
import { getMarketByCode } from "@/shared/lib/markets";
import { ogImages } from "@/shared/lib/seo";
import { compareRefsSchema, dealPriceLines } from "@datum/contracts";
import { Tag, buttonClass } from "@datum/ui";
import { MarketFooter } from "../_components/MarketFooter";
import { MarketHeader } from "../_components/MarketHeader";
import { getCore } from "@/shared/lib/core";
import { loadSearchData } from "../search/_lib/searchData";

export const instant = false;

export const generateMetadata = async ({ params }: PageProps<"/[country]/compare">): Promise<Metadata> => {
  const { country } = await params;
  const market = await getMarketByCode(country);
  if (!market) return {};
  const title = `Compare listings in ${market.name}`;
  const description = "Compare up to four listings side by side: price, area, layout, floor, model and agency. The link carries the comparison.";
  return {
    title,
    description,
    alternates: { canonical: `/${market.code}/compare` },
    openGraph: { title, description, images: ogImages({ country: market.code }) },
  };
};

const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""));

const dealText = (deal: string): string => (deal === "SALE" ? "Sale" : deal === "RENT" ? "Rent" : deal === "PRE_SALE" ? "Pre-sale" : "Exchange");

const Page = async ({ params, searchParams }: PageProps<"/[country]/compare">): Promise<ReactElement> => {
  const [{ country }, query] = await Promise.all([params, searchParams]);
  const { market, markets, counts } = await loadSearchData(country, {});
  const core = getCore();
  const rawRefs = first(query.refs);
  const parsed = rawRefs.length > 0 ? compareRefsSchema.safeParse(rawRefs) : null;
  const refs = parsed?.success ? [...new Set(parsed.data)] : [];
  const cards = (await Promise.all(refs.map((ref) => core.property.getByRef(market.id, ref)))).filter((card) => card != null);
  const money = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };

  return (
    <>
      <MarketHeader market={market} markets={markets} active="search" />
      <main className="page flex-1">
        <section className="pt-14 pb-6">
          <p className="label">Compare · {market.name}</p>
          <h1 className="d2 mt-2">Side by side, up to four.</h1>
          <p className="lead mt-3 max-w-[66ch]">
            The comparison lives in the address bar — share the link and the same listings open for anyone.
            {parsed && !parsed.success ? " The link asked for more than four listings, so it was ignored." : ""}
          </p>
        </section>

        {cards.length === 0 ? (
          <div className="border-t border-ink pt-6">
            <p className="small m-0 max-w-[60ch]">
              No listings to compare yet. Open a property and use “Add to compare”, or paste a link like
              <span className="data"> /{country}/compare?refs=D-1042,D-1044</span>.
            </p>
            <Link href={`/${country}/search`} className={buttonClass({ variant: "primary", className: "mt-4" })}>
              Browse listings
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 border-t border-ink pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => {
              const price = dealPriceLines({
                dealType: card.dealType,
                priceAmount: card.priceAmount,
                depositAmount: card.depositAmount,
                rentAmount: card.rentAmount,
                exchangeNote: card.exchangeNote,
                money,
              });
              return (
                <article key={card.ref} className="flex flex-col border border-line bg-raise p-4">
                  <p className="m-0 flex flex-wrap items-center gap-2">
                    <span className="data text-[12.5px] text-ink-3">{card.ref}</span>
                    <Tag>{dealText(card.dealType)}</Tag>
                  </p>
                  <h2 className="d3 m-0 mt-2 [text-wrap:balance]">
                    <Link href={`/${country}/property/${card.ref}`} className="text-ink no-underline hover:underline">
                      {card.streetAddress}
                    </Link>
                  </h2>
                  <p className="small m-0 mt-1">
                    {card.neighborhood ?? card.districtName} · {card.districtName}
                  </p>
                  <dl className="m-0 mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px]">
                    <dt className="text-ink-3">Price</dt>
                    <dd className="m-0 text-end data">
                      {price.primary}
                      {price.secondary ? <span className="small mt-0.5 block">{price.secondary}</span> : null}
                    </dd>
                    <dt className="text-ink-3">Area</dt>
                    <dd className="m-0 text-end data">{card.areaM2} m²</dd>
                    <dt className="text-ink-3">Layout</dt>
                    <dd className="m-0 text-end">{card.bedrooms} bed · {card.bathrooms} bath</dd>
                    <dt className="text-ink-3">Floor</dt>
                    <dd className="m-0 text-end data">{card.floor != null && card.floorsTotal != null ? `${card.floor} of ${card.floorsTotal}` : "—"}</dd>
                    <dt className="text-ink-3">Built</dt>
                    <dd className="m-0 text-end data">{card.builtYear ?? "—"}</dd>
                    <dt className="text-ink-3">Model</dt>
                    <dd className="m-0 text-end">{card.modelStatus === "READY" ? "3D model ready" : card.modelStatus === "PROCESSING" ? "Processing" : card.modelStatus === "FAILED" ? "Failed" : "—"}</dd>
                    <dt className="text-ink-3">Agency</dt>
                    <dd className="m-0 text-end">{card.agencyName}{card.agencyStatus === "VERIFIED" ? " · Verified" : ""}</dd>
                  </dl>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <MarketFooter market={market} counts={counts} />
    </>
  );
};

export default Page;
