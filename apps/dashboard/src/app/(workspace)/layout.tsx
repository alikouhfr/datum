import type { PropsWithChildren, ReactElement } from "react";
import { roleLabel } from "@/shared/lib/listing";
import { initialsOf } from "@/shared/lib/user";
import { WorkspaceNav } from "./_components/WorkspaceNav";
import { signOutAction } from "./_lib/sessionActions";
import { requireWorkspace } from "./_lib/workspaceData";

const WorkspaceLayout = async ({ children }: PropsWithChildren): Promise<ReactElement> => {
  const { user, workspace, counts } = await requireWorkspace();
  const meta = `${workspace.cityName ?? workspace.countryName} · ${workspace.agentCount} ${workspace.agentCount === 1 ? "agent" : "agents"}`;

  return (
    <div className="grid min-h-svh grid-cols-1 min-[1025px]:grid-cols-[228px_minmax(0,1fr)]">
      <WorkspaceNav
        workspace={{ name: workspace.agencyName, meta }}
        counts={counts}
        userName={user.name}
        roleLabel={roleLabel(user.role)}
      />

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-paper px-6 max-[1024px]:px-4">
          <p className="m-0 min-w-0 truncate text-[13px] text-ink-3">
            {workspace.agencyName} · {workspace.countryName}
          </p>
          <div className="ms-auto flex shrink-0 items-center gap-3">
            <span className="hidden text-[12px] text-ink-3 min-[961px]:inline">{user.name}</span>
            <span
              aria-hidden
              className="data grid size-[34px] place-items-center rounded-field bg-ink text-[11px] text-paper"
            >
              {initialsOf(user.name)}
            </span>
            <form action={signOutAction}>
              <button
                type="submit"
                className="h-8 rounded-field border border-line-strong bg-raise px-2.5 text-[12px] text-ink-2 hover:border-ink hover:text-ink"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <main className="max-w-[1440px] px-6 pt-6 pb-16 max-[1024px]:px-4">{children}</main>
      </div>
    </div>
  );
};

export default WorkspaceLayout;
