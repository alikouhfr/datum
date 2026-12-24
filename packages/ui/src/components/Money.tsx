import { cn } from "../lib/cn";
import { formatMoney } from "../lib/money";
import type { MoneyInput } from "../lib/money";

export type MoneyProps = MoneyInput & {
  className?: string;
};

export const Money = ({ className, ...input }: MoneyProps) => (
  <span className={cn("data whitespace-nowrap", className)}>{formatMoney(input)}</span>
);
