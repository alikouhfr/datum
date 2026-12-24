import type { WorkspaceNavCounts } from "@datum/core";

export type WorkspaceNavProps = {
  workspace: { name: string; meta?: string };
  counts: WorkspaceNavCounts;
  userName: string;
  roleLabel: string;
};
