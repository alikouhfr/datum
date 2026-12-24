import NextLink from "next/link";
import { notFound } from "next/navigation";
import {
  EmptyState,
  LedgerHead,
  LedgerRow,
  LedgerTable,
  Money,
  RecordList,
  SiteFooter,
  SiteHeader,
  Tag,
  buttonClass,
  compactDealPriceLines,
} from "@datum/ui";
import type { DealType } from "@datum/ui";
import { MarketPicker } from "@/components/market-picker";
import { getCore } from "@/lib/core";
import { listingSub } from "@/lib/listing-format";
import type { MarketOption } from "@/types/market";

export const instant = false;

const dealLabels: Record<DealType, string> = {
  SALE: "Sale",
  RENT: "Rent",
  PRE_SALE: "Pre-sale",
  EXCHANGE: "Exchange",
};

const Page = async ({ params }: PageProps<"/[country]">) => {
  const { country } = await params;
  const core = getCore();
  const markets = await core.country.listActiveMarkets();
  const market = markets.find((entry) => entry.code === country);
  if (!market) notFound();

  const [counts, listings] = await Promise.all([
    core.property.counts(market.id),
    core.property.listPublished(market.id, { limit: 5 }),
  ]);

  const pickerMarkets: MarketOption[] = markets.map((entry) => ({
    code: entry.code,
    name: entry.name,
    currency: entry.currency,
    currencyLabel: entry.currencyLabel,
  }));
  const money = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };
  const sampleAmount = market.currencyMinorUnits === 0 ? 17_800_000_000 : 125_000_000;
  const hasListings = counts.published > 0;

  return (
    <>
      <SiteHeader
        links={[
          { label: "Overview", href: `/${market.code}`, active: true },
          { label: "System sheet", href: "/style" },
        ]}
        right={<MarketPicker markets={pickerMarkets} current={market.code} />}
        mobileExtra={<MarketPicker markets={pickerMarkets} current={market.code} />}
      />

      <main className="page flex-1">
        <section className="pt-16 pb-12">
          <p className="label">
            {market.name} · {market.currencyLabel}
          </p>
          <h1 className="d1 mt-3 max-w-[16ch]">The listing is a record, not a brochure.</h1>
          <p className="lead mt-5">
            {hasListings
              ? `${counts.published} published listings in ${market.name}. Search, the property page and the 3D stage arrive in Phases 3 and 4.`
              : `${market.name} has no published listings yet. The seeded inventory lives in Iran.`}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <NextLink href="/style" className={buttonClass({ variant: "primary" })}>
              Open the system sheet
            </NextLink>
            {hasListings ? (
              <NextLink href="#latest" className={buttonClass({ variant: "quiet" })}>
                Latest listings
              </NextLink>
            ) : (
              <NextLink href="/ir" className={buttonClass({ variant: "quiet" })}>
                Open Iran
              </NextLink>
            )}
          </div>
        </section>

        <section id="latest" className="pt-6">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
            <h2 className="m-0 text-[20px] tracking-[-0.01em] [font-stretch:106%] [font-weight:600]">
              Latest listings
            </h2>
            <p className="small m-0">
              {hasListings
                ? `The ${listings.length} newest published listings`
                : "Nothing published in this market yet"}
            </p>
          </div>

          <div className="grid gap-8 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            {hasListings ? (
              <LedgerTable>
                <LedgerHead />
                {listings.map((listing, index) => {
                  const price = compactDealPriceLines({
                    dealType: listing.dealType,
                    priceAmount: listing.priceAmount,
                    pricePerM2Amount: listing.pricePerM2Amount,
                    depositAmount: listing.depositAmount,
                    rentAmount: listing.rentAmount,
                    money,
                  });
                  return (
                    <LedgerRow
                      key={listing.ref}
                      index={String(index + 1).padStart(2, "0")}
                      selected={index === 0}
                      title={listing.streetAddress}
                      sub={listingSub(listing)}
                      area={`${listing.areaM2} m²`}
                      price={price.price}
                      priceSub={price.priceSub ?? undefined}
                    />
                  );
                })}
              </LedgerTable>
            ) : (
              <EmptyState
                title={`No published listings in ${market.name} yet`}
                action={
                  <NextLink href="/ir" className={buttonClass({ size: "sm" })}>
                    Open Iran
                  </NextLink>
                }
              >
                Nothing is published in {market.name} yet. The inventory lives in Iran for now, so
                switching back shows the record.
              </EmptyState>
            )}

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
                {market.enabledDealTypes.map((deal) => (
                  <Tag key={deal} tone={deal === "EXCHANGE" ? "accent" : "neutral"}>
                    {dealLabels[deal]}
                  </Tag>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        note={`Datum client shell, Phase 2 review build. ${market.name} · ${counts.published} published listings.`}
        columns={[
          {
            title: "System",
            links: [
              { label: "Design sheet", href: "/style" },
              { label: "Palette", href: "/style#palette" },
            ],
          },
        ]}
        baseLeft={`Phase 2 · Market & data · ${counts.published} of ${counts.total} published`}
        baseRight="Next 16.5.3 · @datum/ui · @datum/core"
      />
    </>
  );
};

export default Page;
