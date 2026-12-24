import { cache } from "react";
import { redirect } from "next/navigation";
import type { UserRole } from "@datum/contracts";
import type { WorkspaceIdentity, WorkspaceNavCounts } from "@datum/core";
import { auth } from "@/auth";
import { getCore } from "@/shared/lib/core";

export type WorkspaceUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string;
};

export type WorkspaceContext = {
  user: WorkspaceUser;
  workspace: WorkspaceIdentity;
  counts: WorkspaceNavCounts;
};

export const initialsOf = (name: string): string => {
  const parts = name.split(/\s+/).filter((part) => part.length > 0);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

// Session + agency identity + nav counts, cached for the request so layout and page share
// one set of queries. Returns null when there is no agency session (proxy redirects first,
// the layout guards direct renders).
export const workspaceContext = cache(async (): Promise<WorkspaceContext | null> => {
  const session = await auth();
  const user = session?.user;
  if (!user?.id || !user.agencyId) return null;
  const core = getCore();
  const [workspace, counts] = await Promise.all([
    core.workspace.identity(user.agencyId),
    core.workspace.navCounts(user.agencyId),
  ]);
  if (!workspace) return null;
  return {
    user: {
      id: user.id,
      name: user.name ?? "",
      email: user.email ?? "",
      role: user.role,
      agencyId: user.agencyId,
    },
    workspace,
    counts,
  };
});

export const requireWorkspace = async (): Promise<WorkspaceContext> => {
  const context = await workspaceContext();
  if (!context) redirect("/login");
  return context;
};
