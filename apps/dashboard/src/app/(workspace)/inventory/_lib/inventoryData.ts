import type { InventoryFilters } from "@datum/contracts";
import type { DistrictOption, InventoryResult, WorkspaceIdentity } from "@datum/core";
import { getCore } from "@/shared/lib/core";

export type InventoryView = {
  identity: WorkspaceIdentity;
  inventory: InventoryResult;
  districts: DistrictOption[];
};

export const loadInventoryView = async (agencyId: string, filters: InventoryFilters): Promise<InventoryView> => {
  const core = getCore();
  const identity = await core.workspace.identity(agencyId);
  if (!identity) throw new Error("The agency has no market configured.");
  const [inventory, districts] = await Promise.all([
    core.workspace.inventory(agencyId, filters),
    core.workspace.districts(identity.countryId),
  ]);
  return { identity, inventory, districts };
};
