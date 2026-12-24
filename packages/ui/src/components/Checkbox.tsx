import { IconCheck } from "@tabler/icons-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  children?: ReactNode;
};

export const Checkbox = ({ children, className, ...props }: CheckboxProps) => (
  <label
    className={cn(
      "inline-flex cursor-pointer select-none items-center gap-2 text-[13px] text-ink",
      className,
    )}
  >
    <span className="relative inline-flex shrink-0">
      <input
        type="checkbox"
        className="peer size-4 appearance-none rounded-field border border-line-strong bg-raise checked:border-ink checked:bg-ink"
        {...props}
      />
      <IconCheck
        size={12}
        stroke={2.2}
        aria-hidden
        className="pointer-events-none absolute inset-0 m-auto text-sheet opacity-0 peer-checked:opacity-100"
      />
    </span>
    {children}
  </label>
);
