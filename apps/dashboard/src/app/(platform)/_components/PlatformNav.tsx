"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@datum/ui";
import { platformSignOutAction } from "../_lib/platformActions";
import type { PlatformNavProps } from "./platformNav.types";

export const PlatformNav = ({ userName, roleLabel }: PlatformNavProps): ReactElement => {
  const pathname = usePathname();
  const link = (href: string, label: string, active: boolean): ReactElement => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "inline-flex h-14 items-center border-b-2 border-ink px-1 text-[14px] text-ink no-underline"
          : "inline-flex h-14 items-center border-b-2 border-transparent px-1 text-[14px] text-ink-2 no-underline hover:text-ink"
      }
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 px-6 max-[720px]:gap-3 max-[720px]:px-4">
        <Link href="/agencies" className="inline-flex items-center gap-2 text-ink no-underline">
          <Brand size="sm" />
          <span className="label m-0 hidden min-[480px]:inline">Platform</span>
        </Link>
        <nav aria-label="Platform" className="flex items-center gap-5">
          {link("/agencies", "Agencies", pathname === "/agencies")}
          {link("/markets", "Markets", pathname === "/markets")}
        </nav>
        <div className="ms-auto flex items-center gap-3">
          <span className="hidden text-[12px] text-ink-3 min-[961px]:inline">
            {userName} · {roleLabel}
          </span>
          <form action={platformSignOutAction}>
            <button
              type="submit"
              className="h-8 rounded-field border border-line-strong bg-raise px-2.5 text-[12px] text-ink-2 hover:border-ink hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
};
