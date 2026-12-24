import { cn } from "../lib/cn";
import { dealPriceLines } from "../lib/deal-price";
import type { DealPriceInput } from "../lib/deal-price";

export type DealPriceProps = DealPriceInput & {
  size?: "md" | "lg";
  className?: string;
};

export const DealPrice = ({ size = "md", className, ...input }: DealPriceProps) => {
  const { primary, secondary } = dealPriceLines(input);
  return (
    <div className={className}>
      <p className={cn("m-0 text-balance", size === "lg" ? "data-xl" : "data-lg")}>{primary}</p>
      {secondary ? <p className="data m-0 mt-1 text-ink-3">{secondary}</p> : null}
    </div>
  );
};
