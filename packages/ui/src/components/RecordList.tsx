import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type RecordItem = {
  label: string;
  value: ReactNode;
  mono?: boolean;
};

export type RecordListProps = {
  items: RecordItem[];
  className?: string;
};

export const RecordList = ({ items, className }: RecordListProps) => (
  <dl className={cn("divide-y divide-line border-t border-ink", className)}>
    {items.map((item) => (
      <div key={item.label} className="flex items-baseline justify-between gap-4 py-2.5 text-[13.5px]">
        <dt className="text-ink-3">{item.label}</dt>
        <dd className={cn("m-0 text-end", item.mono ? "data" : "[font-weight:520]")}>{item.value}</dd>
      </div>
    ))}
  </dl>
);
