import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type KVItem = {
  label: string;
  value: ReactNode;
  mono?: boolean;
};

export type KVProps = {
  items: KVItem[];
  className?: string;
};

export const KV = ({ items, className }: KVProps) => (
  <dl className={cn("grid grid-cols-1 border-t border-line sm:grid-cols-2", className)}>
    {items.map((item) => (
      <div
        key={item.label}
        className="flex min-w-0 flex-col gap-[3px] border-b border-line py-3 sm:odd:pe-4 sm:even:border-s sm:even:border-line sm:even:ps-4"
      >
        <dt className="text-[12px] text-ink-3">{item.label}</dt>
        <dd className={cn("m-0 text-[15px]", item.mono ? "data" : "[font-weight:520]")}>{item.value}</dd>
      </div>
    ))}
  </dl>
);
