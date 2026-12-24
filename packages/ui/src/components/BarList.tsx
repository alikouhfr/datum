import { cn } from "../lib/cn";

export type BarItem = {
  label: string;
  value: number;
  max: number;
  accent?: boolean;
  valueLabel?: string;
};

export type BarListProps = {
  items: BarItem[];
  className?: string;
};

export const BarList = ({ items, className }: BarListProps) => (
  <div className={cn("flex flex-col", className)}>
    {items.map((item) => {
      const width = item.max > 0 ? Math.min(100, (item.value / item.max) * 100) : 0;
      return (
        <div
          key={item.label}
          className="grid grid-cols-[104px_minmax(0,1fr)_36px] items-center gap-3 border-b border-line py-2.5 text-[13.5px] sm:grid-cols-[132px_minmax(0,1fr)_44px]"
        >
          <span className="truncate">{item.label}</span>
          <span className="block h-1.5 bg-line">
            <span
              className={cn("block h-full", item.accent ? "bg-accent" : "bg-ink")}
              style={{ width: `${width}%` }}
            />
          </span>
          <span className="data text-right">{item.valueLabel ?? item.value}</span>
        </div>
      );
    })}
  </div>
);
