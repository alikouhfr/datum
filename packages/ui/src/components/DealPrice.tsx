import { dealPriceLines } from "@datum/contracts";
import type { DealPriceInput } from "@datum/contracts";
import { cn } from "../lib/cn";

export type DealPriceProps = DealPriceInput & {
  size?: "md" | "lg";
  className?: string;
};

export const DealPrice = ({ size = "md", className, ...input }: DealPriceProps) => {
  const { primary, secondary } = dealPriceLines(input);
  return (
    <div className={className}>
      <p className={cn("m-0 text-balance [overflow-wrap:anywhere]", size === "lg" ? "data-xl" : "data-lg")}>
        {primary}
      </p>
      {secondary ? <p className="data m-0 mt-1 text-ink-3 [overflow-wrap:anywhere]">{secondary}</p> : null}
    </div>
  );
};
