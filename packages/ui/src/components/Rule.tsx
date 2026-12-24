import { cn } from "../lib/cn";

export type RuleProps = {
  strong?: boolean;
  className?: string;
};

export const Rule = ({ strong = false, className }: RuleProps) => (
  <hr className={cn("m-0 border-0 border-t", strong ? "border-ink" : "border-line", className)} />
);
