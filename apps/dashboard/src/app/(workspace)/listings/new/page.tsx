import type { ReactElement } from "react";
import { Breadcrumb, EmptyState } from "@datum/ui";
import { getCore } from "@/shared/lib/core";
import { requireWorkspace } from "../../_lib/workspaceData";
import { NewListingForm } from "./_components/NewListingForm";

export const instant = false;

const Page = async (): Promise<ReactElement> => {
  const { workspace } = await requireWorkspace();
  const districts = await getCore().workspace.districts(workspace.countryId);

  return (
    <>
      <Breadcrumb
        items={[
          { label: workspace.agencyName },
          { label: "Inventory", href: "/inventory" },
          { label: "New listing" },
        ]}
      />

      <div className="mt-4">
        <p className="label m-0">Agency dashboard</p>
        <h1 className="d2 mt-1.5">New listing</h1>
        <p className="small mt-2 max-w-[62ch]">
          Start with the address and the deal type. The editor then takes the location, measured facts,
          pricing, photos and the publish checklist.
        </p>
      </div>

      {districts.length > 0 ? (
        <NewListingForm districts={districts} enabledDeals={workspace.enabledDealTypes} />
      ) : (
        <EmptyState title="No districts in this market">Districts come from the market configuration; nothing to pick yet.</EmptyState>
      )}
    </>
  );
};

export default Page;
