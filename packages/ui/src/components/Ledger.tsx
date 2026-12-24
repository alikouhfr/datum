import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { PropsWithChildren, ReactNode } from "react";
import { cn } from "../lib/cn";

const rowGrid =
  "grid grid-cols-[28px_minmax(0,1fr)_124px_32px] items-center gap-3 min-[961px]:grid-cols-[36px_minmax(0,1fr)_88px_132px_46px] min-[1181px]:grid-cols-[40px_minmax(0,1fr)_96px_150px_48px]";

export type LedgerHeadProps = {
  listingLabel?: string;
  areaLabel?: string;
  priceLabel?: string;
};

export const LedgerHead = ({
  listingLabel = "Listing",
  areaLabel = "Area",
  priceLabel = "Price",
}: LedgerHeadProps) => (
  <div className={cn(rowGrid, "border-b border-ink pb-2 text-[12px] text-ink-3")}>
    <span />
    <span>{listingLabel}</span>
    <span className="hidden text-end min-[961px]:block">{areaLabel}</span>
    <span className="text-end">{priceLabel}</span>
    <span />
  </div>
);

export type LedgerRowProps = {
  index: string;
  title: string;
  price: string;
  href?: string;
  sub?: string;
  area?: ReactNode;
  priceSub?: string;
  selected?: boolean;
  rowId?: string;
  onHover?: () => void;
  className?: string;
};

export const LedgerRow = ({
  index,
  title,
  price,
  href,
  sub,
  area,
  priceSub,
  selected = false,
  rowId,
  onHover,
  className,
}: LedgerRowProps) => {
  const content = (
    <>
      <span className="data flex items-center gap-0.5 ps-0 text-ink-3 min-[961px]:ps-2.5">
        <span aria-hidden className={cn("inline-block size-2 shrink-0", selected ? "bg-accent" : "bg-transparent")} />
        {index}
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] leading-tight tracking-[-0.005em] [font-weight:520] [text-wrap:pretty]">{title}</span>
        {sub ? <span className="mt-[3px] block text-[13px] text-ink-3 [text-wrap:pretty]">{sub}</span> : null}
      </span>
      <span className="data hidden text-end min-[961px]:block">{area ?? "—"}</span>
      <span className="data text-end">
        <b className="block text-[13px] font-medium">{price}</b>
        {priceSub ? <span className="mt-0.5 block text-[12px] text-ink-3">{priceSub}</span> : null}
      </span>
      <span className="flex justify-center text-ink-3">
        <IconChevronRight size={16} stroke={1.75} aria-hidden className="rtl:rotate-180" />
      </span>
    </>
  );

  const classes = cn(
    rowGrid,
    "relative border-b border-line py-3 pe-2.5 ps-0 text-inherit no-underline",
    href && "hover:bg-sheet",
    selected && "bg-sheet",
    className,
  );

  return href ? (
    <Link
      href={href}
      id={rowId}
      onMouseEnter={onHover}
      onFocus={onHover}
      aria-current={selected ? "true" : undefined}
      className={classes}
    >
      {content}
    </Link>
  ) : (
    <div id={rowId} onMouseEnter={onHover} onFocus={onHover} className={classes}>
      {content}
    </div>
  );
};

export type LedgerTableProps = PropsWithChildren<{
  className?: string;
}>;

export const LedgerTable = ({ children, className }: LedgerTableProps) => (
  <div className={cn("border-t border-ink", className)}>{children}</div>
);
