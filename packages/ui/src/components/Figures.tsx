import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type FigureItem = {
  label: string;
  value: ReactNode;
  note?: string;
  mono?: boolean;
};

export type FiguresProps = {
  items: FigureItem[];
  className?: string;
};

export const Figures = ({ items, className }: FiguresProps) => (
  <div className={cn("grid grid-cols-2 border-t border-ink lg:grid-cols-4", className)}>
    {items.map((item, index) => (
      <div
        key={item.label}
        className={cn(
          "border-b border-line py-4 pe-5 lg:border-b-0 lg:border-s lg:border-line lg:ps-5",
          index === 0 && "lg:border-s-0 lg:ps-0",
        )}
      >
        <span className="label">{item.label}</span>
        <span className={cn("mt-1.5 block", item.mono === false ? "d3" : "data-xl")}>{item.value}</span>
        {item.note ? <p className="mt-1.5 text-[12px] leading-[1.35] text-ink-3">{item.note}</p> : null}
      </div>
    ))}
  </div>
);
