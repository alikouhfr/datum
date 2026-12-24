import {
  IconBuilding,
  IconChartBar,
  IconCube,
  IconMessageCircle,
  IconUsers,
} from "@tabler/icons-react";
import { Breadcrumb, EmptyState, Figures, SideNav } from "@datum/ui";

const iconProps = { size: 16, stroke: 1.75, "aria-hidden": true } as const;

const navItems = [
  { label: "Overview", icon: <IconChartBar {...iconProps} />, href: "/", current: true },
  { label: "Inventory", icon: <IconBuilding {...iconProps} />, count: 12 },
  { label: "3D queue", icon: <IconCube {...iconProps} />, count: 2 },
  { label: "Inquiries", icon: <IconMessageCircle {...iconProps} />, count: 4 },
  { label: "Agents", icon: <IconUsers {...iconProps} /> },
];

const Page = () => (
  <div className="grid min-h-svh grid-cols-1 min-[1025px]:grid-cols-[228px_minmax(0,1fr)]">
    <SideNav
      workspace={{ name: "Daneshvar Properties", meta: "District 2 office · 6 agents" }}
      items={navItems}
      footer={<span>Auth lands in Phase 5</span>}
    />

    <div className="min-w-0">
      <div className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-line bg-paper px-6 max-[1024px]:px-4">
        <Breadcrumb
          items={[{ label: "Daneshvar Properties" }, { label: "Overview" }]}
          className="min-w-0 overflow-hidden"
        />
        <div className="ms-auto flex shrink-0 items-center gap-4">
          <span className="hidden text-[12px] text-ink-3 min-[961px]:inline">Phase 1 · shell</span>
          <span className="data grid size-[34px] place-items-center rounded-field bg-ink text-[11px] text-paper">
            MA
          </span>
        </div>
      </div>

      <main className="max-w-[1440px] px-6 pt-6 pb-16 max-[1024px]:px-4">
        <div className="pb-6">
          <p className="label">Agency dashboard</p>
          <h1 className="d2 mt-1.5">Overview shell</h1>
        </div>

        <Figures
          items={[
            { label: "Live listings", value: "—", note: "Inventory queries land in Phase 5" },
            { label: "Model coverage", value: "—", note: "After the first upload" },
            { label: "Views, 7 days", value: "—", note: "Daily rollups land in Phase 5" },
            { label: "Open inquiries", value: "—", note: "Inbox lands in Phase 7" },
          ]}
        />

        <div className="mt-8 grid gap-8 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <EmptyState title="Nothing to show yet">
            The shell runs on the real SideNav, Breadcrumb and Figures components from @datum/ui.
            The figures stay empty on purpose: nothing is seeded in this app yet.
          </EmptyState>

          <div>
            <p className="label mb-3">In this shell</p>
            <dl className="border-t border-ink">
              {[
                ["SideNav", "live · workspace, items"],
                ["Breadcrumb", "live"],
                ["Figures", "live · empty values"],
                ["Inventory, queue, editor", "Phase 5"],
                ["Model upload", "Phase 6"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-[13.5px]"
                >
                  <dt className="text-ink-3">{label}</dt>
                  <dd className="m-0 text-end [font-weight:520]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </main>
    </div>
  </div>
);

export default Page;
