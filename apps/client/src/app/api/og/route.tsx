import { ImageResponse } from "next/og";
import { getCore } from "@/shared/lib/core";
import { dealLabel } from "@/shared/lib/seo";

// Open Graph card for every public route: the listing address, deal and area for property
// pages, the agency name for agency pages, otherwise the market summary. The palette is
// mirrored as literals here because satori cannot read CSS variables.
const PALETTE = { paper: "#E4E6E1", ink: "#12160F", ink2: "#3A413B", ink3: "#5C635D", accent: "#DE5120" };

export const GET = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const country = url.searchParams.get("country") ?? "";
  const ref = url.searchParams.get("ref");
  const slug = url.searchParams.get("agency");
  const core = getCore();
  const market = country ? await core.country.getMarket(country) : null;
  if (!market) return new Response("Not found", { status: 404 });

  let title = `Property in ${market.name}`;
  let kicker = "Measured listings, cut-by-floor models, the pin at the entrance";
  let tag = "DATUM";
  if (ref) {
    const card = await core.property.getByRef(market.id, ref.toUpperCase());
    if (!card) return new Response("Not found", { status: 404 });
    title = card.streetAddress;
    kicker = `${dealLabel(card.dealType)} · ${card.areaM2} m² · ${card.bedrooms} bed · ${card.bathrooms} bath · ${card.neighborhood ?? card.districtName}, ${card.districtName}`;
    tag = `DATUM · ${card.ref}`;
  } else if (slug) {
    const agency = await core.agency.findBySlug(slug);
    if (!agency || agency.countryId !== market.id) return new Response("Not found", { status: 404 });
    title = agency.name;
    kicker = `Estate agency in ${agency.cityName ?? market.name}${agency.status === "VERIFIED" ? " · Verified" : ""}`;
    tag = "DATUM · AGENCY";
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: PALETTE.paper,
          color: PALETTE.ink,
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, fontWeight: 700, letterSpacing: 1.5 }}>
          <div style={{ width: 16, height: 16, backgroundColor: PALETTE.accent }} />
          {tag}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.08, maxWidth: 1000 }}>{title}</div>
          <div style={{ fontSize: 28, color: PALETTE.ink2, maxWidth: 980 }}>{kicker}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: `2px solid ${PALETTE.ink}`, paddingTop: 22, fontSize: 22, color: PALETTE.ink3 }}>
          <span style={{ color: PALETTE.ink }}>Datum · measured property</span>
          <span>{market.name}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
};
