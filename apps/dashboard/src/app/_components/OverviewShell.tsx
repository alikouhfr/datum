import type { ReactElement } from "react";
import { Breadcrumb, EmptyState, Figures, SideNav } from "@datum/ui";
import {
  ICON_PROPS,
  OVERVIEW_FIGURES,
  OVERVIEW_NAV,
  OVERVIEW_NOTES,
  WORKSPACE,
} from "../_lib/overviewModel";

export const OverviewShell = (): ReactElement => (
  <div className="grid min-h-svh grid-cols-1 min-[1025px]:grid-cols-[228px_minmax(0,1fr)]">
    <SideNav
      workspace={WORKSPACE}
      items={OVERVIEW_NAV.map((item) => ({
        label: item.label,
        icon: <item.Icon {...ICON_PROPS} />,
        href: item.href,
        count: item.count,
        current: item.current,
      }))}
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

        <Figures items={OVERVIEW_FIGURES} />

        <div className="mt-8 grid gap-8 min-[961px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <EmptyState title="Nothing to show yet">
            The shell runs on the real SideNav, Breadcrumb and Figures components from @datum/ui.
            The figures stay empty on purpose: nothing is seeded in this app yet.
          </EmptyState>

          <div>
            <p className="label mb-3">In this shell</p>
            <dl className="border-t border-ink">
              {OVERVIEW_NOTES.map((note) => (
                <div
                  key={note.label}
                  className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-[13.5px]"
                >
                  <dt className="text-ink-3">{note.label}</dt>
                  <dd className="m-0 text-end [font-weight:520]">{note.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </main>
    </div>
  </div>
);
