import type { ReactElement } from "react";
import type { AgencyStatus } from "@datum/contracts";
import { Tag } from "@datum/ui";
import { formatDay } from "@/shared/lib/listing";
import { getCore } from "@/shared/lib/core";
import { setAgencyStatusAction } from "../_lib/platformActions";
import { requirePlatformUser } from "../_lib/platformData";

export const instant = false;

const statusTone = (status: AgencyStatus): "ok" | "warn" | "danger" => {
  if (status === "VERIFIED") return "ok";
  if (status === "PENDING") return "warn";
  return "danger";
};

const statusLabelFor = (status: AgencyStatus): string => {
  if (status === "VERIFIED") return "Verified";
  if (status === "PENDING") return "Pending";
  return "Suspended";
};

const Actions = ({ id, status }: { id: string; status: AgencyStatus }): ReactElement => (
  <div className="flex items-center gap-3">
    {status !== "VERIFIED" ? (
      <form action={setAgencyStatusAction}>
        <input type="hidden" name="agencyId" value={id} />
        <input type="hidden" name="status" value="VERIFIED" />
        <button type="submit" className="text-[13px] text-ink underline underline-offset-[3px] hover:text-ink-2">
          Verify
        </button>
      </form>
    ) : null}
    {status !== "SUSPENDED" ? (
      <form action={setAgencyStatusAction}>
        <input type="hidden" name="agencyId" value={id} />
        <input type="hidden" name="status" value="SUSPENDED" />
        <button type="submit" className="text-[13px] text-danger underline underline-offset-[3px] hover:text-ink">
          Suspend
        </button>
      </form>
    ) : null}
  </div>
);

const Page = async (): Promise<ReactElement> => {
  await requirePlatformUser();
  const agencies = await getCore().platform.agencies();

  return (
    <>
      <p className="label m-0">Platform admin</p>
      <h1 className="d2 mt-1.5">Agencies</h1>
      <p className="small mt-2 max-w-[70ch]">
        Verify an agency to put the verified mark on its listings and agency page. Suspending clears
        the mark until you verify it again. {agencies.length} {agencies.length === 1 ? "agency" : "agencies"} on
        the platform.
      </p>
      <p className="small m-0 mt-2 max-w-[74ch] border border-line bg-sheet px-3 py-2">
        Registration is invite-only and rate-limited: agencies are onboarded here by the platform team,
        and the public agency registration form opens with accounts (Phase 7).
      </p>

      {/* Desktop ledger table; below 961 px the same agencies stack as cards. */}
      <div className="mt-6 hidden border-t border-ink min-[961px]:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line text-[12px] text-ink-3">
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Agency</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Market</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">People</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Listings</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Status</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Verified</th>
              <th className="py-2 font-normal">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {agencies.map((agency) => (
              <tr key={agency.id} className="align-baseline">
                <td className="py-3 pe-4">
                  <p className="m-0 text-[14px] [font-weight:520]">{agency.name}</p>
                  <p className="small m-0 mt-0.5 data">{agency.slug}</p>
                </td>
                <td className="py-3 pe-4 text-[13.5px]">
                  {agency.cityName ?? "—"}
                  {agency.countryName ? ` · ${agency.countryName}` : ""}
                </td>
                <td className="data py-3 pe-4 text-[13.5px]">{agency.usersCount}</td>
                <td className="data py-3 pe-4 text-[13.5px]">{agency.listingsCount}</td>
                <td className="py-3 pe-4">
                  <Tag tone={statusTone(agency.status)}>{statusLabelFor(agency.status)}</Tag>
                </td>
                <td className="data py-3 pe-4 text-[12.5px] text-ink-2">
                  {agency.verifiedAt ? formatDay(agency.verifiedAt) : "—"}
                </td>
                <td className="py-3">
                  <Actions id={agency.id} status={agency.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="m-0 mt-6 list-none divide-y divide-line border-y border-ink p-0 min-[961px]:hidden">
        {agencies.map((agency) => (
          <li key={agency.id} className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 text-[15px] [font-weight:520]">{agency.name}</p>
                <p className="small m-0 mt-0.5 data">{agency.slug}</p>
              </div>
              <Tag tone={statusTone(agency.status)}>{statusLabelFor(agency.status)}</Tag>
            </div>
            <p className="small m-0 mt-2">
              {agency.cityName ?? "—"}
              {agency.countryName ? ` · ${agency.countryName}` : ""} · {agency.usersCount} people ·{" "}
              {agency.listingsCount} listings
            </p>
            <p className="small m-0 mt-1">
              Verified: <span className="data">{agency.verifiedAt ? formatDay(agency.verifiedAt) : "—"}</span>
            </p>
            <div className="mt-3">
              <Actions id={agency.id} status={agency.status} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
};

export default Page;
