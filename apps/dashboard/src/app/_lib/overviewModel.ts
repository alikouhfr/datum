import {
  IconBuilding,
  IconChartBar,
  IconCube,
  IconMessageCircle,
  IconUsers,
} from "@tabler/icons-react";

export const ICON_PROPS = { size: 16, stroke: 1.75, "aria-hidden": true } as const;

export type OverviewNavItem = {
  label: string;
  Icon: typeof IconChartBar;
  href?: string;
  count?: number;
  current?: boolean;
};

export const WORKSPACE = { name: "Daneshvar Properties", meta: "District 2 office · 6 agents" };

export const OVERVIEW_NAV: OverviewNavItem[] = [
  { label: "Overview", Icon: IconChartBar, href: "/", current: true },
  { label: "Inventory", Icon: IconBuilding, count: 12 },
  { label: "3D queue", Icon: IconCube, count: 2 },
  { label: "Inquiries", Icon: IconMessageCircle, count: 4 },
  { label: "Agents", Icon: IconUsers },
];

export type OverviewFigure = { label: string; value: string; note: string };

export const OVERVIEW_FIGURES: OverviewFigure[] = [
  { label: "Live listings", value: "—", note: "Inventory queries land in Phase 5" },
  { label: "Model coverage", value: "—", note: "After the first upload" },
  { label: "Views, 7 days", value: "—", note: "Daily rollups land in Phase 5" },
  { label: "Open inquiries", value: "—", note: "Inbox lands in Phase 7" },
];

export type OverviewNote = { label: string; value: string };

export const OVERVIEW_NOTES: OverviewNote[] = [
  { label: "SideNav", value: "live · workspace, items" },
  { label: "Breadcrumb", value: "live" },
  { label: "Figures", value: "live · empty values" },
  { label: "Inventory, queue, editor", value: "Phase 5" },
  { label: "Model upload", value: "Phase 6" },
];
