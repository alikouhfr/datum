import type { ReactElement } from "react";
import NextLink from "next/link";
import { Tag } from "@datum/ui";
import type { AgencyBlockProps } from "./agencyBlock.types";

export const AgencyBlock = ({ marketCode, card }: AgencyBlockProps): ReactElement => (
  <div>
    <p className="label mb-3">Agency</p>
    <div className="flex flex-wrap items-center gap-2">
      <NextLink
        href={`/${marketCode}/agency/${card.agencySlug}`}
        className="text-[18px] [font-weight:600] text-ink underline-offset-4 hover:underline"
      >
        {card.agencyName}
      </NextLink>
      {card.agencyStatus === "VERIFIED" ? (
        <Tag tone="ok">Verified</Tag>
      ) : card.agencyStatus === "SUSPENDED" ? (
        <Tag tone="danger">Agency suspended</Tag>
      ) : (
        <Tag tone="warn">Pending review</Tag>
      )}
    </div>
    <p className="small mt-2">
      {card.agentName ? `Listed by ${card.agentName}` : "No agent assigned to this listing"}
      {" · "}
      <NextLink
        href={`/${marketCode}/agency/${card.agencySlug}`}
        className="text-ink-2 underline underline-offset-[3px] hover:text-ink"
      >
        See the agency’s listings
      </NextLink>
    </p>
  </div>
);
