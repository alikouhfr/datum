"use client";

import type { ReactElement } from "react";
import { usePathname } from "next/navigation";
import { IconBuilding, IconChartBar, IconCube, IconMessageCircle, IconUsers } from "@tabler/icons-react";
import { SideNav } from "@datum/ui";
import type { SideItem } from "@datum/ui";
import type { WorkspaceNavProps } from "./workspaceNav.types";

// Sidebar from the prototype: live counts from the agency scope; sections whose screens
// land in later phases render disabled (SideNav drops the href when absent).
export const WorkspaceNav = ({ workspace, counts, userName, roleLabel }: WorkspaceNavProps): ReactElement => {
  const pathname = usePathname();
  const items: SideItem[] = [
    { label: "Overview", icon: <IconChartBar size={16} stroke={1.75} aria-hidden />, href: "/", current: pathname === "/" },
    {
      label: "Inventory",
      icon: <IconBuilding size={16} stroke={1.75} aria-hidden />,
      href: "/inventory",
      current: pathname === "/inventory" || pathname.startsWith("/listings"),
      count: counts.inventory,
    },
    { label: "3D queue", icon: <IconCube size={16} stroke={1.75} aria-hidden />, count: counts.modelQueue },
    {
      label: "Inquiries",
      icon: <IconMessageCircle size={16} stroke={1.75} aria-hidden />,
      href: "/inquiries",
      current: pathname === "/inquiries" || pathname.startsWith("/inquiries/"),
      count: counts.openInquiries,
    },
    { label: "Agents", icon: <IconUsers size={16} stroke={1.75} aria-hidden /> },
  ];

  return (
    <SideNav
      workspace={workspace}
      items={items}
      footer={
        <p className="m-0 px-2.5 text-[12px] leading-[1.4] text-ink-3 max-[1024px]:hidden">
          {userName}
          <br />
          {roleLabel}
        </p>
      }
    />
  );
};
