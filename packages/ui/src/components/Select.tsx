import type { SelectHTMLAttributes } from "react";
import { cn } from "../lib/cn";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

// Native select, styled to the field spec. A custom listbox arrives in Phase 3 with
// the market picker, which needs the keyboard listbox pattern.
export const Select = ({ className, ...props }: SelectProps) => (
  <select
    className={cn(
      "h-10 w-full rounded-field border border-line-strong bg-raise ps-3 pe-2 text-[14px] text-ink hover:border-ink-2 focus:border-ink focus:outline-2 focus:outline-offset-1 focus:outline-accent-text disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
);
