"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import { IconMenu2, IconX } from "@tabler/icons-react";
import { Brand } from "./Brand";
import { cn } from "../lib/cn";

export type HeaderLink = {
  label: string;
  href: string;
  active?: boolean;
};

export type SiteHeaderProps = {
  links: HeaderLink[];
  right?: ReactNode;
  mobileExtra?: ReactNode;
  menuLabel?: string;
  brandHref?: string;
};

const iconProps = { size: 16, stroke: 1.75, "aria-hidden": true } as const;

export const SiteHeader = ({
  links,
  right,
  mobileExtra,
  menuLabel = "Menu",
  brandHref = "/",
}: SiteHeaderProps) => {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="page flex h-16 items-center gap-6 max-[960px]:gap-3">
        <Brand href={brandHref} />
        <nav aria-label="Primary" className="hidden h-16 items-stretch gap-6 min-[961px]:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={cn(
                "inline-flex items-center border-b-2 border-transparent pt-0.5 text-[14px] text-ink-2 no-underline transition-colors hover:text-ink",
                link.active && "border-ink text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        {right ? (
          <div className="ms-auto flex items-center gap-4 max-[960px]:hidden">{right}</div>
        ) : null}
        <button
          type="button"
          className="ms-auto hidden h-9 cursor-pointer items-center gap-2 rounded-field border border-ink px-3 text-[13px] [font-weight:520] text-ink max-[960px]:inline-flex"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <IconX {...iconProps} /> : <IconMenu2 {...iconProps} />}
          {open ? "Close" : menuLabel}
        </button>
      </div>

      {open ? (
        <div id="site-menu" className="border-t border-line bg-sheet py-3 min-[961px]:hidden">
          <nav aria-label="Primary, mobile" className="page flex flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={link.active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="border-b border-line py-2.5 text-[15px] text-ink no-underline last:border-b-0"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {mobileExtra ? <div className="page border-t border-line pt-3">{mobileExtra}</div> : null}
        </div>
      ) : null}
    </header>
  );
};
