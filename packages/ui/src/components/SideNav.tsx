import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type SideItem = {
  label: string;
  icon?: ReactNode;
  href?: string;
  count?: string | number;
  current?: boolean;
};

export type SideNavProps = {
  workspace: { name: string; meta?: string };
  items: SideItem[];
  footer?: ReactNode;
  className?: string;
};

export const SideNav = ({ workspace, items, footer, className }: SideNavProps) => (
  <aside
    className={cn(
      "flex shrink-0 flex-col gap-6 border-e border-line bg-sheet px-3 py-4 max-[1024px]:flex-row max-[1024px]:items-center max-[1024px]:gap-4 max-[1024px]:overflow-x-auto max-[1024px]:border-e-0 max-[1024px]:border-b max-[1024px]:px-4 max-[1024px]:py-2.5 min-[1025px]:sticky min-[1025px]:top-0 min-[1025px]:h-svh min-[1025px]:w-[228px]",
      className,
    )}
  >
    <div className="px-2 pt-1.5 max-[1024px]:hidden">
      <b className="block text-[14px] [font-weight:560]">{workspace.name}</b>
      {workspace.meta ? <span className="text-[12px] text-ink-3">{workspace.meta}</span> : null}
    </div>

    <nav
      aria-label="Workspace"
      className="flex flex-col gap-0.5 max-[1024px]:flex-row max-[1024px]:gap-1"
    >
      {items.map((item) => {
        const classes = cn(
          "flex h-9 items-center gap-2.5 whitespace-nowrap rounded-field px-2.5 text-[14px] text-ink-2 no-underline max-[1024px]:h-[34px]",
          item.href
            ? "hover:bg-paper hover:text-ink"
            : "cursor-not-allowed opacity-55",
          item.current && "bg-ink text-paper hover:bg-ink hover:text-paper",
        );
        const inner = (
          <>
            {item.icon ? (
              <span aria-hidden className="shrink-0 opacity-80 [&>svg]:size-4">
                {item.icon}
              </span>
            ) : null}
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span
                className={cn(
                  "data ms-auto rounded-field border px-1.5 py-px text-[11px]",
                  item.current ? "border-paper/30 text-paper" : "border-line text-ink-3",
                )}
              >
                {item.count}
              </span>
            ) : null}
          </>
        );
        return item.href ? (
          <a
            key={item.label}
            href={item.href}
            aria-current={item.current ? "page" : undefined}
            className={classes}
          >
            {inner}
          </a>
        ) : (
          <span key={item.label} aria-disabled="true" className={classes}>
            {inner}
          </span>
        );
      })}
    </nav>

    {footer ? (
      <div className="mt-auto px-2 text-[12px] text-ink-3 max-[1024px]:hidden">{footer}</div>
    ) : null}
  </aside>
);
