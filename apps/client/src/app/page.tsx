import NextLink from "next/link";
import {
  DealPrice,
  KV,
  LedgerHead,
  LedgerRow,
  LedgerTable,
  SiteFooter,
  SiteHeader,
  Tag,
  buttonClass,
} from "@datum/ui";

const navLinks = [
  { label: "Sheet", href: "/style" },
  { label: "Palette", href: "/style#palette" },
  { label: "Type", href: "/style#type" },
  { label: "Components", href: "/style#components" },
];

const toman = { minorUnits: 0, label: "Toman" };

const Home = () => (
  <>
    <SiteHeader
      links={navLinks}
      right={
        <>
          <span className="text-[13px] text-ink-3">IR · Toman</span>
          <NextLink href="/style" className={buttonClass({ variant: "primary", size: "sm" })}>
            System sheet
          </NextLink>
        </>
      }
    />

    <main className="page flex-1">
      <section className="pt-16 pb-12">
        <p className="label">Phase 1 · System</p>
        <h1 className="d1 mt-3 max-w-[16ch]">The listing is a record, not a brochure.</h1>
        <p className="lead mt-5">
          The client shell is running on @datum/ui: tokens, fonts and components ported from the
          approved sheet. Search, the property page and the 3D stage arrive in Phases 3 and 4.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-4">
          <NextLink href="/style" className={buttonClass({ variant: "primary" })}>
            Open the system sheet
          </NextLink>
          <NextLink href="/style#palette" className={buttonClass({ variant: "quiet" })}>
            See the tokens
          </NextLink>
        </div>
      </section>

      <section className="pt-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
          <h2 className="m-0 text-[20px] [font-stretch:106%] tracking-[-0.01em] [font-weight:600]">
            A listing, in the system
          </h2>
          <p className="small m-0">Specimen data from the prototype</p>
        </div>

        <div className="grid gap-8 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <LedgerTable>
            <LedgerHead />
            <LedgerRow
              index="01"
              selected
              title="No. 12, Sarv-e Gharbi Alley"
              sub="Saadat Abad, D2 · floor 3 of 6"
              area="185 m²"
              price="17.8 B"
              priceSub="96.2 M / m²"
            />
            <LedgerRow
              index="02"
              title="Unit 4, 8 Golestan-e Dovvom"
              sub="Zafaraniyeh, D3 · floor 4 of 5"
              area="142 m²"
              price="19.7 B"
              priceSub="138.4 M / m²"
            />
            <LedgerRow
              index="03"
              title="No. 7, Niavaran Park Lane"
              sub="Niavaran, D1 · floor 2 of 4"
              area="210 m²"
              price="24.2 B"
              priceSub="115.2 M / m²"
            />
          </LedgerTable>

          <div className="flex flex-col gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="d3">D-1042</h3>
                <Tag tone="ok">Published</Tag>
                <Tag tone="accent">Model ready</Tag>
              </div>
              <DealPrice
                className="mt-3"
                dealType="SALE"
                priceAmount={17_800_000_000}
                pricePerM2Amount={96_200_000}
                money={toman}
              />
            </div>
            <KV
              items={[
                { label: "Area", value: "185 m²", mono: true },
                { label: "Bedrooms", value: "3", mono: true },
                { label: "Floor", value: "3 of 6", mono: true },
                { label: "Built", value: "2019", mono: true },
                { label: "Parking", value: "1", mono: true },
                { label: "Storage", value: "1", mono: true },
              ]}
            />
          </div>
        </div>
      </section>
    </main>

    <SiteFooter
      note="Client app shell, Phase 1. Listings measured in Tehran; Iran is the first market."
      columns={[
        {
          title: "System",
          links: [
            { label: "Design sheet", href: "/style" },
            { label: "Palette", href: "/style#palette" },
          ],
        },
      ]}
      baseLeft="Phase 1 · System · specimen data"
      baseRight="Next 16.5.3 · @datum/ui"
    />
  </>
);

export default Home;
