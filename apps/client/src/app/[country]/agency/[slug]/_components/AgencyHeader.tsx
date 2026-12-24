import type { ReactElement } from "react";
import { Breadcrumb, Tag } from "@datum/ui";
import type { AgencyHeaderProps } from "./agencyHeader.types";

export const AgencyHeader = ({ marketCode, marketName, agency }: AgencyHeaderProps): ReactElement => (
  <section className="pt-8 pb-4">
    <Breadcrumb items={[{ label: marketName, href: `/${marketCode}` }, { label: agency.name }]} />
    <div className="mt-6 border-t border-ink pt-4">
      <p className="label m-0">Agency</p>
      <h1 className="d2 mt-2">{agency.name}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {agency.status === "VERIFIED" ? (
          <Tag tone="ok">Verified</Tag>
        ) : agency.status === "SUSPENDED" ? (
          <Tag tone="danger">Agency suspended</Tag>
        ) : (
          <Tag tone="warn">Pending review</Tag>
        )}
        <span className="small">
          {[agency.cityName, agency.phone].filter(Boolean).join(" · ")}
        </span>
      </div>
    </div>
  </section>
);
