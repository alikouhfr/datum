import { formatMoney } from "@datum/contracts";
import type { MoneyInput } from "@datum/contracts";
import { cn } from "../lib/cn";

export type MoneyProps = MoneyInput & {
  className?: string;
};

export const Money = ({ className, ...input }: MoneyProps) => (
  <span className={cn("data whitespace-nowrap", className)}>{formatMoney(input)}</span>
);
