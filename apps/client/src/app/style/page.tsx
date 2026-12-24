import NextLink from "next/link";
import type { ReactNode } from "react";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBuilding,
  IconBuildingCommunity,
  IconCalendar,
  IconChartBar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconClock,
  IconCompass,
  IconCube,
  IconDownload,
  IconExternalLink,
  IconEye,
  IconFileText,
  IconFilter,
  IconMapPin,
  IconMessageCircle,
  IconPencil,
  IconPhone,
  IconPhoto,
  IconRefresh,
  IconRulerMeasure,
  IconSearch,
  IconSettings,
  IconShare2,
  IconSortDescending,
  IconTrash,
  IconUpload,
  IconUsers,
} from "@tabler/icons-react";
import {
  BarList,
  Brand,
  Breadcrumb,
  Button,
  Checkbox,
  DealPrice,
  EmptyState,
  Field,
  Figures,
  Input,
  KV,
  LedgerHead,
  LedgerRow,
  LedgerTable,
  Link,
  Money,
  RecordList,
  Segmented,
  Select,
  Skeleton,
  StepsNav,
  Tag,
  buttonClass,
  linkClass,
} from "@datum/ui";

const toman = { minorUnits: 0, label: "Toman" };
const iconProps = { size: 16, stroke: 1.75, "aria-hidden": true } as const;

const SheetSection = ({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note: string;
  children: ReactNode;
}) => (
  <section aria-labelledby={`${id}-h`} className="pt-12">
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
      <h2
        id={`${id}-h`}
        className="m-0 text-[20px] tracking-[-0.01em] [font-stretch:106%] [font-weight:600]"
      >
        {title}
      </h2>
      <p className="small m-0">{note}</p>
    </div>
    {children}
  </section>
);

const SpecRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-1 items-baseline gap-1 border-b border-line py-3 min-[701px]:grid-cols-[160px_minmax(0,1fr)] min-[701px]:gap-4">
    <span className="label">{label}</span>
    <span className="text-[14px] leading-[1.5] text-ink-2">{children}</span>
  </div>
);

const Swatch = ({
  label,
  hex,
  role,
  bg,
  fg,
  border,
  children,
}: {
  label: string;
  hex: string;
  role: string;
  bg: string;
  fg: string;
  border?: string;
  children?: ReactNode;
}) => (
  <div className="border-b border-line py-4 pe-4">
    <div
      className="data mb-2.5 grid h-20 place-items-center border px-2 text-center"
      style={{ background: bg, color: fg, borderColor: border ?? "var(--ink)" }}
    >
      {children}
    </div>
    <h3 className="m-0 mb-0.5 text-[14px] [font-weight:600]">{label}</h3>
    <p className="m-0 text-[12px] text-ink-3">
      {hex} · {role}
    </p>
  </div>
);

const iconSet: { name: string; Icon: typeof IconSearch }[] = [
  { name: "search", Icon: IconSearch },
  { name: "map-pin", Icon: IconMapPin },
  { name: "cube", Icon: IconCube },
  { name: "building", Icon: IconBuilding },
  { name: "building-community", Icon: IconBuildingCommunity },
  { name: "chart-bar", Icon: IconChartBar },
  { name: "users", Icon: IconUsers },
  { name: "settings", Icon: IconSettings },
  { name: "message-circle", Icon: IconMessageCircle },
  { name: "chevron-right", Icon: IconChevronRight },
  { name: "chevron-left", Icon: IconChevronLeft },
  { name: "arrow-right", Icon: IconArrowRight },
  { name: "check", Icon: IconCheck },
  { name: "circle-check", Icon: IconCircleCheck },
  { name: "alert-triangle", Icon: IconAlertTriangle },
  { name: "upload", Icon: IconUpload },
  { name: "download", Icon: IconDownload },
  { name: "refresh", Icon: IconRefresh },
  { name: "external-link", Icon: IconExternalLink },
  { name: "phone", Icon: IconPhone },
  { name: "share-2", Icon: IconShare2 },
  { name: "compass", Icon: IconCompass },
  { name: "ruler-measure", Icon: IconRulerMeasure },
  { name: "calendar", Icon: IconCalendar },
  { name: "eye", Icon: IconEye },
  { name: "filter", Icon: IconFilter },
  { name: "sort-descending", Icon: IconSortDescending },
  { name: "clock", Icon: IconClock },
  { name: "photo", Icon: IconPhoto },
  { name: "file-text", Icon: IconFileText },
  { name: "trash", Icon: IconTrash },
  { name: "pencil", Icon: IconPencil },
];

const Page = () => (
  <>
    <header className="border-b border-line bg-paper">
      <div className="page flex h-16 items-center justify-between gap-4">
        <Brand href="/" />
        <span className="data hidden text-ink-3 min-[700px]:inline">sheet 00 · system</span>
        <NextLink href="/" className={linkClass({ variant: "quiet", className: "text-[13px]" })}>
          Client shell
        </NextLink>
      </div>
    </header>

    <main className="page pb-4">
      <div className="grid items-end gap-6 py-8 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h1 className="d2">System sheet</h1>
          <p className="lead mt-3">
            The sheet approved in the prototype, running on live code from @datum/ui. Hover and
            focus work here; the segmented controls are live.
          </p>
        </div>
        <p className="small m-0">
          Tokens live in <span className="data">packages/ui/src/styles/tokens.css</span>; the
          contrast claims on this page are asserted in the package tests. Stage and map surfaces
          arrive with Phases 3 and 4.
        </p>
      </div>

      {/* Palette */}
      <SheetSection id="palette" title="Palette" note="Contrast measured on the ground it ships on">
        <div className="grid grid-cols-1 border-t border-ink min-[700px]:grid-cols-2 min-[961px]:grid-cols-4">
          <Swatch label="paper" hex="#E4E6E1" role="page ground" bg="var(--paper)" fg="var(--ink)" />
          <Swatch label="sheet" hex="#F2F3EE" role="panels, hover rows" bg="var(--sheet)" fg="var(--ink)" />
          <Swatch label="raise" hex="#FBFBF7" role="inputs, selects" bg="var(--raise)" fg="var(--ink)" />
          <Swatch label="ink" hex="#12160F" role="14.6:1 on paper" bg="var(--ink)" fg="var(--paper)" />

          <Swatch label="ink-2" hex="#3A413B" role="body copy · 8.4:1" bg="var(--ink-2)" fg="var(--paper)" />
          <Swatch label="ink-3" hex="#5C635D" role="labels · 4.9:1 on paper" bg="var(--ink-3)" fg="var(--sheet)" />
          <Swatch label="line" hex="#C3C7BE" role="hairline, no ratio rule" bg="var(--line)" fg="var(--ink)" />
          <Swatch label="line-strong" hex="#767D74" role="control borders · 3.4:1" bg="var(--line-strong)" fg="var(--raise)" />

          <Swatch label="accent" hex="#DE5120" role="fill · 3.2:1 on paper" bg="var(--accent)" fg="var(--ink)" />
          <Swatch
            label="accent-ink"
            hex="#12160F"
            role="never white on accent"
            bg="var(--accent)"
            fg="var(--accent-ink)"
          >
            <b>ink on accent 4.6:1</b>
          </Swatch>
          <Swatch
            label="accent-text"
            hex="#A0360F"
            role="links, small text · 5.5:1"
            bg="var(--accent-text)"
            fg="var(--sheet)"
          />
          <Swatch
            label="status"
            hex="#28603D · #855600 · #9B2419"
            role="on paper, all above 4.5:1"
            bg="var(--sheet)"
            fg="var(--ink)"
            border="var(--line)"
          >
            <span style={{ color: "var(--ok)", fontWeight: 600 }}>ok 5.9</span>
            {" · "}
            <span style={{ color: "var(--warn)", fontWeight: 600 }}>warn 5.0</span>
            {" · "}
            <span style={{ color: "var(--danger)", fontWeight: 600 }}>danger 6.3</span>
          </Swatch>

          <Swatch label="stage" hex="#0F120F" role="model surface" bg="var(--stage)" fg="var(--stage-text)" />
          <Swatch
            label="stage-muted"
            hex="#9AA096"
            role="HUD secondary"
            bg="var(--stage)"
            fg="var(--stage-text)"
          >
            <span style={{ color: "var(--stage-muted)" }}>muted 7.0:1</span>
          </Swatch>
          <Swatch
            label="stage-accent"
            hex="#F0703F"
            role="section line, active"
            bg="var(--stage)"
            fg="var(--stage-text)"
          >
            <b style={{ color: "var(--stage-accent)" }}>accent 6.4:1</b>
          </Swatch>
          <Swatch
            label="stage-text"
            hex="#E6E8E0"
            role="HUD primary"
            bg="var(--stage)"
            fg="var(--stage-text)"
          >
            <b>15.3:1</b>
          </Swatch>
        </div>
        <p className="small mt-4">
          Ratios are WCAG 2.1 contrast against the named surface.{" "}
          <span className="data">accent</span> is a fill token and is never used as a glyph colour;{" "}
          <span className="data">accent-text</span> is its text-safe sibling.
        </p>
      </SheetSection>

      {/* Typography */}
      <SheetSection id="type" title="Typography" note="Two families. Width does the talking, not weight.">
        <div className="grid gap-7 min-[961px]:grid-cols-12">
          <div className="min-[961px]:col-span-8">
            <p className="label mb-2">Display · Archivo, wdth 112, wght 600, tracking −0.022em</p>
            <p className="d1 mb-6">No. 12, Sarv-e Gharbi Alley</p>
            <p className="label mb-2">Heading · Archivo, wdth 106, wght 600</p>
            <p className="d2 mb-6">Inventory by district</p>
            <p className="label mb-2">Body · Archivo, wdth 100, 15px / 1.5, max 66ch</p>
            <p className="m-0 max-w-[66ch] text-[15px] text-ink-2">
              Every listing carries a measured floor plan, a pin at the entrance and, where the
              agency captured one, a 3D model you can rotate and cut by floor.
            </p>
          </div>
          <div className="min-[961px]:col-span-4">
            <p className="label mb-2">Data · Azeret Mono, 12–34px, tabular</p>
            <p className="data-xl mb-1.5">17,800,000,000</p>
            <p className="data m-0 mb-5">
              185 m² · 3 of 6 · 96.2 M / m²
              <br />
              35.7672°N 51.3735°E
              <br />
              86,400 tris · 4.2 MB · v3
            </p>
            <p className="label mb-2">Persian · Vazirmatn, 400 / 600</p>
            <p lang="fa" dir="rtl" className="font-fa m-0 mb-1.5 text-[20px] leading-[1.7]">
              آپارتمان ۱۲، کوچه سرو غربی
            </p>
            <p lang="fa" dir="rtl" className="font-fa m-0 text-[14px] leading-[1.9] text-ink-2">
              هر آگهی با نقشه اندازه‌گیری‌شده، نشانِ ورودی ساختمان و مدل سه‌بعدی منتشر می‌شود.
            </p>
          </div>
        </div>
        <div className="mt-7 border-t border-ink">
          <SpecRow label="Display / d1">
            Archivo · clamp 34–60px · wdth 112 · wght 600 · line-height 0.98 · used once per page
          </SpecRow>
          <SpecRow label="Heading / d2–d3">
            Archivo · 34 / 24 / 19px · wdth 106–110 · wght 600 · sentence case
          </SpecRow>
          <SpecRow label="Body / lead">Archivo 15px · line-height 1.5 · 66ch max · ink-2 on paper</SpecRow>
          <SpecRow label="Label">
            Archivo 12px · wght 500 · ink-3 · sentence case, never an eyebrow above a heading
          </SpecRow>
          <SpecRow label="Data">
            Azeret Mono 12–13px in tables, 19–34px for figures · tabular numerals · Latin digits
          </SpecRow>
          <SpecRow label="Persian">
            Vazirmatn 400/600 · line-height 1.7+ · Persian digits in UI copy, Latin digits for
            refs, coordinates and model metadata
          </SpecRow>
        </div>
      </SheetSection>

      {/* Form and spacing */}
      <SheetSection id="form" title="Form and spacing" note="Rules before boxes, boxes before shadows">
        <div className="grid gap-6 min-[961px]:grid-cols-3">
          <div>
            <p className="label mb-2.5">Spacing · 4px base</p>
            <div className="flex h-20 items-end">
              {[4, 8, 12, 16, 24, 32, 48].map((size, index) => (
                <span
                  key={size}
                  className="block bg-ink"
                  style={{ width: size, height: size, marginInlineStart: index === 0 ? 0 : 8 }}
                />
              ))}
            </div>
            <p className="small mt-2.5">
              4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Sections use 48–64 above and 24–32 below a
              heading.
            </p>
          </div>
          <div>
            <p className="label mb-2.5">Radii</p>
            <div className="flex gap-3">
              {[0, 2, 4].map((radius) => (
                <span
                  key={radius}
                  className="data grid h-10 w-[52px] place-items-center border border-ink"
                  style={{ borderRadius: radius }}
                >
                  {radius}
                </span>
              ))}
            </div>
            <p className="small mt-2.5">
              0 media and panels · 2 controls, tags, map chrome · 4 dialogs only. Pills are never
              used.
            </p>
          </div>
          <div>
            <p className="label mb-2.5">Elevation</p>
            <div className="flex items-end gap-3">
              <span className="block h-12 w-20 border border-line bg-sheet" />
              <span className="block h-12 w-20 border border-ink bg-raise" />
              <span className="block h-12 w-20 bg-stage" />
            </div>
            <p className="small mt-2.5">
              No drop shadows. Depth comes from ground shifts (paper → sheet → raise) and the dark
              stage. Only the map and HUD use an alpha scrim.
            </p>
          </div>
        </div>
      </SheetSection>

      {/* Components */}
      <SheetSection id="components" title="Components" note="Live controls; hover and focus work on this page">
        <div className="grid gap-x-6 gap-y-7 min-[961px]:grid-cols-2">
          <div className="flex flex-col gap-3.5">
            <span className="label">Buttons</span>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Search</Button>
              <Button>Open the model</Button>
              <Button variant="quiet">Cancel</Button>
              <Button disabled>Unavailable</Button>
            </div>
            <p className="small m-0">
              Rest: accent fill, ink text (4.6:1). Hover: #E96A35. Pressed: #C24519, paper text.
              Focus: 2px #A0360F, offset 2. Disabled: 40%. Transition 150 ms, colour only.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="label">Segmented, tags, checkbox</span>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Deal type specimen"
                options={[
                  { value: "buy", label: "Buy" },
                  { value: "rent", label: "Rent" },
                  { value: "presale", label: "Pre-sale" },
                ]}
              />
              <Checkbox defaultChecked>Has 3D model</Checkbox>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone="ok">Published</Tag>
              <Tag tone="accent">Model 62%</Tag>
              <Tag tone="warn">No model</Tag>
              <Tag tone="danger">Failed</Tag>
              <Tag tone="muted">Draft</Tag>
              <Tag solid>In review</Tag>
            </div>
            <p className="small m-0">
              Segmented controls are 36px high. Tags carry a 6px square, not a pill. Checkboxes are
              16px, ink fill when checked.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="label">Fields</span>
            <div className="flex flex-wrap gap-4">
              <Field label="District" htmlFor="ds-district" className="min-w-[160px] flex-1">
                <Input id="ds-district" type="text" defaultValue="Saadat Abad" />
              </Field>
              <Field label="Deal" htmlFor="ds-deal" className="min-w-[160px] flex-1">
                <Select id="ds-deal" defaultValue="Buy">
                  <option>Buy</option>
                  <option>Rent</option>
                  <option>Exchange</option>
                </Select>
              </Field>
            </div>
            <p className="small m-0">
              40px high, 1px line-strong border (3.4:1), raise fill. Focus: ink border plus 2px
              accent-text outline. Placeholder ink-3.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="label">Data rows and links</span>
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
            </LedgerTable>
            <div className="flex flex-wrap gap-4 pt-1 text-[13.5px]">
              <Link href="#components">Default link</Link>
              <Link href="#components" variant="accent">
                Accent link
              </Link>
              <Link href="#components" variant="quiet">
                Quiet link
              </Link>
            </div>
            <p className="small m-0">
              Rows are links, never cards. The selected row shifts to sheet and turns the index
              square accent. Numerals are right-aligned in mono.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="label">Deal price</span>
            <div className="flex flex-col gap-4 rounded-field border border-line bg-sheet p-4">
              {(
                [
                  ["Sale", { dealType: "SALE", priceAmount: 17_800_000_000, pricePerM2Amount: 96_200_000 }],
                  ["Rent, deposit + monthly", { dealType: "RENT", depositAmount: 4_200_000_000, rentAmount: 38_000_000 }],
                  ["Rent, رهن کامل", { dealType: "RENT", depositAmount: 6_000_000_000 }],
                  [
                    "Exchange, difference",
                    {
                      dealType: "EXCHANGE",
                      priceAmount: 2_400_000_000,
                      exchangeNote: "Accepts a two-bedroom unit in District 2.",
                    },
                  ],
                  ["Exchange, straight swap", { dealType: "EXCHANGE" }],
                ] as const
              ).map(([label, input]) => (
                <div
                  key={label}
                  className="grid items-baseline gap-2 border-b border-line pb-4 min-[700px]:grid-cols-[150px_minmax(0,1fr)] min-[700px]:gap-3 last:border-b-0 last:pb-0"
                >
                  <span className="label">{label}</span>
                  <DealPrice {...input} money={toman} />
                </div>
              ))}
            </div>
            <p className="small m-0">
              DealPrice reads the deal rules, never a formatted string: sale and pre-sale show a
              price and a price per m², a rent with no monthly is a full deposit, and an exchange
              has no price per m².
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <span className="label">Money, loading, empty</span>
            <div className="flex flex-col gap-2 rounded-field border border-line bg-sheet p-4 text-[14px]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span>Sale, Iran (IRT, 0 decimals)</span>
                <Money amount={17_800_000_000} minorUnits={0} label="Toman" />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span>Ledger form, compact</span>
                <Money amount={17_800_000_000} compact />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span>Sale, UAE (AED, 2 decimals)</span>
                <Money amount={125_000_000} minorUnits={2} label="AED" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-16" />
            </div>
            <EmptyState
              title="No listings match those filters"
              action={
                <a href="#components" className={linkClass()}>
                  Clear the filters
                </a>
              }
            >
              Widen the price band, drop the model requirement, or pick a neighbouring district.
            </EmptyState>
          </div>
        </div>
      </SheetSection>

      {/* Blocks */}
      <SheetSection id="blocks" title="Data blocks" note="Plates, figures, bars, records, steps">
        <Figures
          items={[
            { label: "Live listings", value: "9", note: "Published and currently in the feed" },
            { label: "Model coverage", value: "60%", note: "6 of 10 published listings" },
            { label: "Views, 7 days", value: "1,482", note: "Rolled up per day" },
            { label: "Open inquiries", value: "4", note: "None older than two days" },
          ]}
        />
        <div className="mt-8 grid gap-x-6 gap-y-8 min-[961px]:grid-cols-2">
          <div className="flex flex-col gap-3.5">
            <span className="label">KV · spec plate</span>
            <KV
              items={[
                { label: "Area", value: "185 m²", mono: true },
                { label: "Bedrooms", value: "3", mono: true },
                { label: "Bathrooms", value: "2", mono: true },
                { label: "Floor", value: "3 of 6", mono: true },
                { label: "Built", value: "2019", mono: true },
                { label: "Facing", value: "South", mono: false },
              ]}
            />
          </div>
          <div className="flex flex-col gap-3.5">
            <span className="label">Record list · model record</span>
            <RecordList
              items={[
                { label: "File", value: "sarvgharbi-v3.glb", mono: true },
                { label: "Upload", value: "GLB 2.0 · Draco · KTX2 4.2 MB", mono: true },
                { label: "Triangles", value: "86,400", mono: true },
                { label: "Levels", value: "6 storeys", mono: true },
                {
                  label: "Status",
                  value: <Tag tone="ok">Ready</Tag>,
                },
              ]}
            />
          </div>
          <div className="flex flex-col gap-3.5">
            <span className="label">Bar list · inventory by district</span>
            <BarList
              items={[
                { label: "Saadat Abad", value: 4, max: 4 },
                { label: "Vanak", value: 3, max: 4 },
                { label: "Zafaraniyeh", value: 2, max: 4 },
                { label: "Niavaran", value: 1, max: 4, accent: true },
              ]}
            />
            <p className="small m-0">One bar list per panel; accent marks the row under review.</p>
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3.5">
              <span className="label">Breadcrumb</span>
              <Breadcrumb
                items={[
                  { label: "Inventory", href: "#blocks" },
                  { label: "D-1042" },
                ]}
              />
            </div>
            <div className="flex flex-col gap-3.5">
              <span className="label">Steps nav · listing editor</span>
              <StepsNav
                label="Listing editor specimen"
                items={[
                  { label: "Basics", meta: "01", state: "done" },
                  { label: "Location", meta: "02", state: "current" },
                  { label: "Specs", meta: "03" },
                  { label: "Pricing", meta: "04" },
                  { label: "Media", meta: "05" },
                  { label: "Publish", meta: "06" },
                ]}
              />
            </div>
          </div>
        </div>
      </SheetSection>

      {/* Icons */}
      <SheetSection id="icons" title="Icons" note="Tabler Icons · 16px · 1.75 stroke · inherit currentColor">
        <div className="grid grid-cols-4 border-t border-ink min-[961px]:grid-cols-8">
          {iconSet.map(({ name, Icon }) => (
            <div
              key={name}
              className="data flex flex-col items-center gap-2 border-b border-line px-2 py-3.5 text-center text-[12px] leading-[1.2] text-ink-3 [overflow-wrap:anywhere]"
            >
              <Icon {...iconProps} className="text-ink" />
              {name}
            </div>
          ))}
        </div>
        <p className="small mt-3.5">
          Icons only appear where they replace a label or mark a control (sidebar, map zoom, stage
          buttons). They are never used as decorative toppers above headings.
        </p>
      </SheetSection>

      {/* Markets */}
      <SheetSection id="markets" title="Markets and agencies" note="From the 23 Dec answers: Q1, Q2, Q9">
        <div className="grid gap-x-6 gap-y-6 min-[961px]:grid-cols-12">
          <div className="flex flex-col gap-4 min-[961px]:col-span-5">
            <span className="label">Market picker · header, closed and open</span>
            <span className="inline-flex h-10 items-center gap-2 self-start rounded-field border border-ink bg-raise px-3 text-[14px] [font-weight:520]">
              IR <b className="data text-[12px] font-normal text-ink-3">· Toman</b>
              <span aria-hidden className="text-[12px] text-ink-3">
                ▾
              </span>
            </span>
            <div className="w-full max-w-[280px] border border-ink bg-raise">
              <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5 text-[13.5px] [font-weight:560]">
                <span>Iran</span>
                <span className="data">IR · Toman</span>
              </div>
              <p className="m-0 px-3 py-2 text-[12px] leading-[1.45] text-ink-3">
                The next market appears in <span className="data">position</span> order. Choosing
                one loads <span className="data">/{`{code}`}</span> with its currency and locale.
              </p>
            </div>
            <p className="small m-0">
              Country code and currency only, no flags. A button that opens a listbox; Enter
              follows the link to that market’s home.
            </p>
          </div>
          <div className="flex flex-col gap-4 min-[961px]:col-span-7">
            <span className="label">Agency line · deal chips</span>
            <span className="inline-flex flex-wrap items-center gap-2 text-[14px]">
              <span>Listed by</span>
              <b className="[font-weight:560]">Daneshvar Properties</b>
              <Tag tone="ok" plain>
                Verified
              </Tag>
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Deal types specimen"
                options={[
                  { value: "buy", label: "Buy" },
                  { value: "rent", label: "Rent" },
                  { value: "presale", label: "Pre-sale" },
                  { value: "exchange", label: "Exchange" },
                ]}
              />
              <span className="small">
                The fourth chip only appears where <span className="data">enabled_deal_types</span>{" "}
                includes it
              </span>
            </div>
            <p className="small m-0">
              Marketplace attribution is one line in the address block; the verified mark only
              shows on agencies the platform team has verified.
            </p>
          </div>
        </div>
      </SheetSection>

      {/* RTL */}
      <SheetSection id="rtl" title="Right to left" note="Persian is a first-class locale, not a translation layer">
        <div className="grid gap-x-6 gap-y-6 min-[961px]:grid-cols-12">
          <div className="min-[961px]:col-span-7">
            <div dir="rtl" className="font-fa border border-ink bg-sheet p-6">
              <h3 className="m-0 mb-1 text-[22px] leading-[1.3] [font-weight:600]">
                جست‌وجو بر اساس متراژ، قیمت هر متر و خودِ ساختمان
              </h3>
              <p className="m-0 mb-4 text-[14px] text-ink-2">
                هر آگهی با نقشه اندازه‌گیری‌شده، نشانِ ورودی و مدل سه‌بعدی منتشر می‌شود.
              </p>
              <div className="flex border border-ink bg-raise">
                <div className="flex-1 px-3 py-1.5">
                  <span className="block text-[11px] text-ink-3">شهر</span>
                  <b className="text-[14px] font-medium">تهران</b>
                </div>
                <div className="flex-1 border-s border-line px-3 py-1.5">
                  <span className="block text-[11px] text-ink-3">نوع معامله</span>
                  <b className="text-[14px] font-medium">خرید</b>
                </div>
                <div className="flex-1 border-s border-line px-3 py-1.5">
                  <span className="block text-[11px] text-ink-3">منطقه</span>
                  <b className="text-[14px] font-medium">همه مناطق</b>
                </div>
              </div>
            </div>
          </div>
          <div className="min-[961px]:col-span-5">
            <ul className="m-0 list-none p-0">
              {[
                "Tailwind logical utilities only (ps-*, ms-*, start-*); no physical left or right.",
                "Vazirmatn for Persian copy; Archivo and Azeret Mono still carry Latin refs and numerals.",
                "Persian digits in UI copy; Latin digits for D-1042, coordinates and model metadata.",
                "Maps stay in the same orientation. Only directional icons (arrows, chevrons) mirror.",
              ].map((rule) => (
                <li key={rule} className="border-b border-line py-2.5 text-[13.5px] text-ink-2">
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SheetSection>

      {/* Motion */}
      <SheetSection id="motion" title="Motion" note="One authored moment, one tween, no loops">
        <div className="border-t border-ink">
          <SpecRow label="Section cut">
            180 ms crossfade of the cut plane and readout; the camera does not move. This is the
            signature interaction.
          </SpecRow>
          <SpecRow label="Camera preset">
            560 ms cubic ease-out on position, target and fov. Exterior 30° · Street 46° · Plan
            top-down.
          </SpecRow>
          <SpecRow label="Controls">
            Colour and border change in 120–140 ms; nothing lifts or scales on hover.
          </SpecRow>
          <SpecRow label="Reduced motion">
            Presets snap, auto-rotate stops, the cut still changes state and the readout still
            announces it.
          </SpecRow>
        </div>
      </SheetSection>

      {/* Rules */}
      <SheetSection id="rules" title="Rules of the system" note="Short enough to check in review">
        <div className="grid gap-x-6 gap-y-6 min-[961px]:grid-cols-2">
          <div>
            <h3 className="m-0 mb-2 text-[15px] [font-weight:600]">Do</h3>
            <ul className="m-0 list-none p-0">
              {[
                "Lead with the record: address, area, floor, price, model state.",
                "Use a rule before a box; ink rules open sections, hairline rules separate rows.",
                "Keep numerals in mono and align them right in tables.",
                "Say when a fact is missing: “No model”, “Survey booked 27 Dec”.",
                "Keep one accent per screen and never use accent as body text.",
              ].map((rule) => (
                <li key={rule} className="border-b border-line py-2 text-[14px] text-ink-2">
                  {rule}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="m-0 mb-2 text-[15px] [font-weight:600]">Don’t</h3>
            <ul className="m-0 list-none p-0">
              {[
                "No hero metrics, icon toppers, feature tiles or eyebrows.",
                "No pill controls, glass panels or shadows standing in for hierarchy.",
                "No stock photography of smiling agents or skylines.",
                "No invented scores, valuations or “trending” badges.",
                "No third font, no extra weight set, no gradient text.",
              ].map((rule) => (
                <li key={rule} className="border-b border-line py-2 text-[14px] text-ink-2">
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-ink pt-5">
          <span className="label">Next surface</span>
          <NextLink href="/" className={buttonClass({ size: "sm" })}>
            Client shell
          </NextLink>
          <span className="small m-0">Stage and map specimens land in Phases 3 and 4.</span>
        </div>
      </SheetSection>
    </main>

    <footer className="border-t border-ink">
      <div className="page flex flex-wrap justify-between gap-4 py-6 text-[12px] text-ink-3">
        <span>Datum · sheet 00 · Phase 1</span>
        <span className="flex gap-3">
          <NextLink href="/" className={linkClass({ className: "text-[12px]" })}>
            Client shell
          </NextLink>
          <NextLink href="/style#components" className={linkClass({ className: "text-[12px]" })}>
            Components
          </NextLink>
        </span>
      </div>
    </footer>
  </>
);

export default Page;
