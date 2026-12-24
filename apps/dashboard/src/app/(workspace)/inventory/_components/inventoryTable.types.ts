import type { InventoryRow, WorkspaceIdentity } from "@datum/core";

export type InventoryTableProps = {
  rows: InventoryRow[];
  identity: WorkspaceIdentity;
};
