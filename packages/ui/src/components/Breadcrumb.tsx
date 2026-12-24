import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";

export type Crumb = {
  label: string;
  href?: string;
};

export type BreadcrumbProps = {
  items: Crumb[];
  className?: string;
};

export const Breadcrumb = ({ items, className }: BreadcrumbProps) => (
  <nav aria-label="Breadcrumb" className={className}>
    <ol className="m-0 flex list-none items-center gap-1.5 p-0 text-[13px]">
      {items.map((item, index) => (
        <li key={item.label} className="flex items-center gap-1.5 whitespace-nowrap">
          {index > 0 ? (
            <IconChevronRight
              size={14}
              stroke={1.75}
              aria-hidden
              className="text-ink-3 rtl:rotate-180"
            />
          ) : null}
          {item.href ? (
            <Link
              href={item.href}
              className="text-ink-3 no-underline hover:text-ink hover:underline hover:underline-offset-[3px]"
            >
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="text-ink">
              {item.label}
            </span>
          )}
        </li>
      ))}
    </ol>
  </nav>
);
