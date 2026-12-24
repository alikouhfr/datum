import type { ReactElement } from "react";
import Link from "next/link";
import { parseInventoryFilters } from "@datum/contracts";
import { Breadcrumb, EmptyState, buttonClass } from "@datum/ui";
import { InventoryFilters } from "./_components/InventoryFilters";
import { InventoryTable } from "./_components/InventoryTable";
import { loadInventoryView } from "./_lib/inventoryData";
import { requireWorkspace } from "../_lib/workspaceData";

export const instant = false;

const Page = async ({ searchParams }: PageProps<"/inventory">): Promise<ReactElement> => {
  const { workspace } = await requireWorkspace();
  const params = await searchParams;
  const filters = parseInventoryFilters(params);
  const view = await loadInventoryView(workspace.agencyId, filters);
  const { inventory, identity, districts } = view;
  const filtered = Object.values(filters).some((value) => value !== undefined && value !== "");

  return (
    <>
      <Breadcrumb items={[{ label: identity.agencyName }, { label: "Inventory" }]} />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 pb-5">
        <div>
          <p className="label m-0">Agency dashboard</p>
          <h1 className="d2 mt-1.5">Inventory</h1>
          <p className="small mt-2">
            {inventory.counts.all} {inventory.counts.all === 1 ? "listing" : "listings"} at {identity.agencyName} ·
            amounts in {identity.currencyLabel}
          </p>
        </div>
        <Link href="/listings/new" className={buttonClass({ variant: "primary" })}>
          New listing
        </Link>
      </div>

      <InventoryFilters filters={filters} districts={districts} enabledDeals={identity.enabledDealTypes} />

      <div className="mt-5 flex items-baseline justify-between gap-4">
        <p className="small m-0">
          Showing {inventory.rows.length} of {inventory.counts.all}
        </p>
        <p className="small m-0">
          {inventory.counts.published} live · {inventory.counts.draft} draft
          {inventory.counts.archived > 0 ? ` · ${inventory.counts.archived} archived` : ""}
        </p>
      </div>

      {inventory.rows.length > 0 ? (
        <InventoryTable rows={inventory.rows} identity={identity} />
      ) : (
        <EmptyState title="No listings match these filters">
          {filtered ? (
            <Link href="/inventory" className="text-ink underline underline-offset-[3px]">
              Clear filters
            </Link>
          ) : (
            <Link href="/listings/new" className="text-ink underline underline-offset-[3px]">
              Create the first listing
            </Link>
          )}
        </EmptyState>
      )}
    </>
  );
};

export default Page;
