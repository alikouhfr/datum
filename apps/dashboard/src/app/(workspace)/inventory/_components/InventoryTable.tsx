import type { ReactElement } from "react";
import Link from "next/link";
import { Tag } from "@datum/ui";
import { DEAL_LABELS, formatDay, modelLabel, modelTone, statusLabel, statusTone } from "@/shared/lib/listing";
import { inventoryPriceLines } from "../_lib/inventoryFormat";
import type { InventoryTableProps } from "./inventoryTable.types";

const th = "whitespace-nowrap py-2 pe-4 text-[12px] font-normal text-ink-3";

// Desktop keeps the ledger table from the prototype; below 961 px the same rows stack as
// cards so the page never scrolls sideways on a phone.
export const InventoryTable = ({ rows, identity }: InventoryTableProps): ReactElement => (
  <>
    <div className="hidden min-[961px]:block">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-ink">
            <th className={th}>Property</th>
            <th className={th}>Status</th>
            <th className={th}>Deal</th>
            <th className={`${th} text-end`}>Area</th>
            <th className={th}>Price</th>
            <th className={th}>Model</th>
            <th className={`${th} text-end`}>Views · 7d</th>
            <th className={th}>Updated</th>
            <th className={th}>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => {
            const lines = inventoryPriceLines(row, identity);
            return (
              <tr key={row.ref} className="align-baseline">
                <td className="py-3 pe-4">
                  <Link href={`/listings/${row.ref}`} className="text-[14px] [font-weight:520] text-ink no-underline hover:underline">
                    {row.streetAddress}
                  </Link>
                  <p className="small m-0 mt-0.5">
                    <span className="data">{row.ref}</span> · {row.districtName}
                    {row.neighborhood ? ` · ${row.neighborhood}` : ""}
                  </p>
                </td>
                <td className="py-3 pe-4">
                  <Tag tone={statusTone(row.status)}>{statusLabel(row.status)}</Tag>
                </td>
                <td className="whitespace-nowrap py-3 pe-4 text-[13.5px]">{DEAL_LABELS[row.dealType]}</td>
                <td className="data whitespace-nowrap py-3 pe-4 text-end text-[13.5px]">{row.areaM2} m²</td>
                <td className="py-3 pe-4 text-[13.5px]">
                  <span className="data block">{lines.primary}</span>
                  {lines.secondary ? <span className="small mt-0.5 block">{lines.secondary}</span> : null}
                </td>
                <td className="py-3 pe-4">
                  <Tag tone={modelTone(row.modelStatus)}>{modelLabel(row.modelStatus)}</Tag>
                </td>
                <td className="data py-3 pe-4 text-end text-[13.5px]">{row.views7d.toLocaleString("en-US")}</td>
                <td className="data whitespace-nowrap py-3 pe-4 text-[13px] text-ink-2">{formatDay(row.updatedAt)}</td>
                <td className="py-3">
                  <Link href={`/listings/${row.ref}?step=basics`} className="whitespace-nowrap text-[13px] text-ink underline underline-offset-[3px]">
                    Open
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    <ul className="m-0 list-none divide-y divide-line border-b border-line p-0 min-[961px]:hidden">
      {rows.map((row) => {
        const lines = inventoryPriceLines(row, identity);
        return (
          <li key={row.ref} className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/listings/${row.ref}`} className="text-[15px] [font-weight:520] text-ink no-underline">
                  {row.streetAddress}
                </Link>
                <p className="small m-0 mt-0.5">
                  <span className="data">{row.ref}</span> · {row.districtName}
                  {row.neighborhood ? ` · ${row.neighborhood}` : ""}
                </p>
              </div>
              <Link href={`/listings/${row.ref}?step=basics`} className="shrink-0 text-[13px] text-ink underline underline-offset-[3px]">
                Open
              </Link>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Tag tone={statusTone(row.status)}>{statusLabel(row.status)}</Tag>
              <Tag tone={modelTone(row.modelStatus)}>{modelLabel(row.modelStatus)}</Tag>
              <span className="text-[12.5px] text-ink-3">{DEAL_LABELS[row.dealType]}</span>
              <span className="data text-[12.5px] text-ink-3">{row.areaM2} m²</span>
            </div>
            <p className="data m-0 mt-2 text-[14px]">{lines.primary}</p>
            {lines.secondary ? <p className="small m-0 mt-0.5">{lines.secondary}</p> : null}
            <p className="small m-0 mt-2">
              {row.views7d.toLocaleString("en-US")} views · 7d · updated <span className="data">{formatDay(row.updatedAt)}</span>
            </p>
          </li>
        );
      })}
    </ul>
  </>
);
