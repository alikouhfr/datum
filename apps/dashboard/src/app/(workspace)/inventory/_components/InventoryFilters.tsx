import type { ReactElement } from "react";
import Link from "next/link";
import { Field, Input, Select, buttonClass } from "@datum/ui";
import { DEAL_LABELS } from "@/shared/lib/listing";
import type { InventoryFiltersProps } from "./inventoryFilters.types";

// Plain GET form: the filters live in the URL so the table is server-rendered and links
// are shareable. Field names match parseInventoryFilters.
export const InventoryFilters = ({ filters, districts, enabledDeals }: InventoryFiltersProps): ReactElement => {
  const active = Object.values(filters).some((value) => value !== undefined && value !== "");

  return (
    <form
      action="/inventory"
      method="get"
      className="grid gap-3 border-t border-ink pt-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_150px_150px_190px_auto] lg:items-end"
    >
      <Field label="Search" htmlFor="inv-q">
        <Input id="inv-q" name="q" defaultValue={filters.q ?? ""} placeholder="Address, ref or district" />
      </Field>
      <Field label="Status" htmlFor="inv-status">
        <Select id="inv-status" name="status" defaultValue={filters.status ?? ""}>
          <option value="">All statuses</option>
          <option value="PUBLISHED">Live</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </Select>
      </Field>
      <Field label="Deal" htmlFor="inv-deal">
        <Select id="inv-deal" name="deal" defaultValue={filters.deal ?? ""}>
          <option value="">All deals</option>
          {enabledDeals.map((deal) => (
            <option key={deal} value={deal}>
              {DEAL_LABELS[deal]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="District" htmlFor="inv-district">
        <Select id="inv-district" name="district" defaultValue={filters.district ?? ""}>
          <option value="">All districts</option>
          {districts.map((district) => (
            <option key={district.id} value={district.slug}>
              {district.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex items-center gap-3">
        <button type="submit" className={buttonClass()}>
          Apply
        </button>
        {active ? (
          <Link href="/inventory" className="text-[13px] text-ink-2 underline underline-offset-4 hover:text-ink">
            Clear filters
          </Link>
        ) : null}
      </div>
    </form>
  );
};
