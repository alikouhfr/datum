import type { ReactElement } from "react";
import { SiteFooter } from "@datum/ui";
import type { MarketFooterProps } from "./marketFooter.types";

export const MarketFooter = ({ market, counts }: MarketFooterProps): ReactElement => (
  <SiteFooter
    note={`Datum, Phase 3 review build. ${market.name} · ${counts.published} published listings.`}
    columns={[
      {
        title: "System",
        links: [
          { label: "Design sheet", href: "/style" },
          { label: "Palette", href: "/style#palette" },
        ],
      },
    ]}
    baseLeft={`Phase 3 · Client browse · ${counts.published} published · ${counts.total} total`}
    baseRight="Next 16.5.3 · @datum/ui · @datum/core"
  />
);
