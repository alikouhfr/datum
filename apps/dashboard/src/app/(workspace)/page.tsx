import type { ReactElement } from "react";
import Link from "next/link";
import { BarList, Breadcrumb, EmptyState, Figures, Tag, buttonClass } from "@datum/ui";
import { loadOverviewView } from "./_lib/overviewData";
import { requireWorkspace } from "./_lib/workspaceData";

export const instant = false;

const Page = async (): Promise<ReactElement> => {
  const { workspace, counts } = await requireWorkspace();
  const view = await loadOverviewView(workspace.agencyId, counts.inventory);

  return (
    <>
      <Breadcrumb items={[{ label: workspace.agencyName }, { label: "Overview" }]} />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 pb-6">
        <div>
          <p className="label m-0">Agency dashboard</p>
          <h1 className="d2 mt-1.5">Overview</h1>
          <p className="small mt-2 max-w-[70ch]">{view.headline}</p>
        </div>
        <Link href="/listings/new" className={buttonClass({ variant: "primary" })}>
          New listing
        </Link>
      </div>

      <Figures items={view.figures} />

      <div className="mt-10 grid gap-10 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section aria-labelledby="district-h">
          <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-ink pb-2">
            <h2 id="district-h" className="label m-0 text-ink">
              Inventory by district
            </h2>
            <p className="small m-0">{view.districtNote}</p>
          </div>
          {view.districtBars.length > 0 ? (
            <BarList items={view.districtBars} />
          ) : (
            <EmptyState title="No listings yet">
              Districts fill in as soon as the agency has its first listing in the inventory.
            </EmptyState>
          )}
        </section>

        <section aria-labelledby="attention-h">
          <div className="mb-3 border-b border-ink pb-2">
            <h2 id="attention-h" className="label m-0 text-ink">
              Needs attention
            </h2>
            <p className="small m-0 mt-1">Ordered by what blocks a listing</p>
          </div>
          {view.needsAttention.length > 0 ? (
            <ul className="m-0 list-none divide-y divide-line border-b border-line p-0">
              {view.needsAttention.map((item) => (
                <li key={item.ref} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="m-0 text-[14px] [font-weight:520] leading-snug">{item.streetAddress}</p>
                    <p className="small m-0 mt-0.5">
                      <span className="data">{item.ref}</span> · {item.reason}
                    </p>
                  </div>
                  <Link href={`/listings/${item.ref}`} className="shrink-0 text-[13px] text-ink underline underline-offset-[3px]">
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nothing is blocked">Every live listing has a pin, photos and working pricing.</EmptyState>
          )}
        </section>
      </div>

      <section aria-labelledby="queue-h" className="mt-10">
        <div className="mb-3 border-b border-ink pb-2">
          <h2 id="queue-h" className="label m-0 text-ink">
            Model queue
          </h2>
          <p className="small m-0 mt-1">Uploads in flight and the ones that failed validation</p>
        </div>
        {view.modelQueue.length > 0 ? (
          <ul className="m-0 list-none divide-y divide-line border-b border-line p-0">
            {view.modelQueue.map((item) => (
              <li key={`${item.ref}-${item.fileName}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                <div className="min-w-0">
                  <p className="m-0 text-[14px] [font-weight:520]">
                    <span className="data">{item.ref}</span> · {item.streetAddress}
                  </p>
                  <p className="small m-0 mt-0.5">
                    <span className="data">{item.fileName}</span>
                    {item.failureReason ? ` · ${item.failureReason}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Tag tone={item.status === "FAILED" ? "danger" : "warn"}>
                    {item.status === "FAILED" ? "Failed" : "Processing"}
                  </Tag>
                  <span className="text-[12px] text-ink-3">{item.updatedLabel}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="The queue is clear">No uploads are processing or failed right now.</EmptyState>
        )}
      </section>
    </>
  );
};

export default Page;
