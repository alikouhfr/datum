import type { ReactElement } from "react";
import Link from "next/link";
import { Tag } from "@datum/ui";
import { formatDay } from "@/shared/lib/listing";
import { INQUIRY_OPTIONS, inquiryLabel, inquiryTone, parseInquiryFilter } from "@/shared/lib/inquiry";
import { pickSearchParam } from "@/shared/lib/searchParams";
import { getCore } from "@/shared/lib/core";
import { requireWorkspace } from "../_lib/workspaceData";

export const instant = false;

const Page = async ({ searchParams }: PageProps<"/inquiries">): Promise<ReactElement> => {
  const { workspace } = await requireWorkspace();
  const query = await searchParams;
  const filter = parseInquiryFilter(pickSearchParam(query, "status"));
  const inbox = await getCore().inquiry.inbox(workspace.agencyId, filter);

  return (
    <>
      <p className="label m-0">Inquiry inbox</p>
      <h1 className="d1 mt-1.5">Inquiries</h1>
      <p className="small mt-2 max-w-[68ch]">
        Every inquiry on {workspace.agencyName} listings lands here. Open a listing from an inquiry to
        see its full record; replies are saved as a note on the inquiry and marked Replied.
      </p>

      <nav aria-label="Inquiry status" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-b border-line pb-3">
        {INQUIRY_OPTIONS.map((option) => {
          const active = (filter ?? "ALL") === option.value;
          const count = inbox.counts[option.value];
          const href = option.value === "ALL" ? "/inquiries" : `/inquiries?status=${option.value}`;
          return (
            <Link
              key={option.value}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "inline-flex items-center gap-2 text-[13.5px] text-ink no-underline [border-bottom:2px_solid_var(--ink)] [margin-bottom:-13px] [padding-bottom:11px]"
                  : "inline-flex items-center gap-2 text-[13.5px] text-ink-2 no-underline hover:text-ink"
              }
            >
              {option.label}
              <span className="data text-[12px] text-ink-3">{count}</span>
            </Link>
          );
        })}
      </nav>

      {inbox.rows.length === 0 ? (
        <p className="small mt-8 max-w-[60ch]">
          No inquiries {filter ? `with status ${inquiryLabel(filter).toLowerCase()}` : "yet"}. When a
          buyer sends the form on a listing page it appears here for this agency only.
        </p>
      ) : (
        <ul className="m-0 mt-2 list-none divide-y divide-line border-b border-line p-0">
          {inbox.rows.map((item) => (
            <li key={item.id} className="py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="m-0 flex flex-wrap items-center gap-2">
                    <Tag tone={inquiryTone(item.status)}>{inquiryLabel(item.status)}</Tag>
                    <span className="data text-[12.5px] text-ink-3">{item.propertyRef}</span>
                  </p>
                  <p className="m-0 mt-1.5 text-[15px] [font-weight:520]">{item.name}</p>
                  <p className="small m-0 mt-0.5">
                    <a href={`tel:${item.phone}`} className="text-ink-2 underline underline-offset-[3px]">
                      {item.phone}
                    </a>
                    {item.email ? ` · ${item.email}` : ""} · {item.districtName}
                  </p>
                </div>
                <Link
                  href={`/inquiries/${item.id}`}
                  aria-label={`Open inquiry from ${item.name}`}
                  className="shrink-0 text-[13px] text-ink underline underline-offset-[3px]"
                >
                  Open
                </Link>
              </div>
              <p className="m-0 mt-2 line-clamp-2 max-w-[86ch] text-[13.5px] leading-relaxed text-ink-2">
                {item.message}
              </p>
              <p className="small m-0 mt-1.5">
                {item.streetAddress} · received <span className="data">{formatDay(item.createdAt)}</span>
                {item.source ? ` · ${item.source}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default Page;
