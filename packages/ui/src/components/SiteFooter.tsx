import Link from "next/link";
import { Brand } from "./Brand";
import type { HeaderLink } from "./SiteHeader";

export type FooterColumn = {
  title: string;
  links: HeaderLink[];
};

export type SiteFooterProps = {
  note?: string;
  columns?: FooterColumn[];
  baseLeft?: string;
  baseRight?: string;
};

export const SiteFooter = ({ note, columns = [], baseLeft, baseRight }: SiteFooterProps) => (
  <footer className="mt-16 border-t border-ink pt-8 pb-12">
    <div className="page">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-[2fr_repeat(3,minmax(0,1fr))]">
        <div>
          <Brand href="/" size="sm" />
          {note ? <p className="small mt-3 max-w-[32ch] [text-wrap:pretty]">{note}</p> : null}
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="label mb-2.5">{column.title}</h2>
            {column.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block py-1 text-[13px] text-ink-2 no-underline hover:text-ink hover:underline hover:underline-offset-[3px]"
              >
                {link.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap justify-between gap-4 border-t border-line pt-3 text-[12px] text-ink-3">
        <span>{baseLeft}</span>
        <span>{baseRight}</span>
      </div>
    </div>
  </footer>
);
