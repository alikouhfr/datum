import type { ReactElement } from "react";
import { cn } from "../lib/cn";
import type { TextareaProps } from "./textarea.types";

export const Textarea = ({ className, rows = 4, ...props }: TextareaProps): ReactElement => (
  <textarea
    rows={rows}
    className={cn(
      "min-h-[112px] w-full resize-y rounded-field border border-line-strong bg-raise px-3 py-2.5 text-[14px] leading-[1.5] text-ink placeholder:text-ink-3 hover:border-ink-2 focus:border-ink focus:outline-2 focus:outline-offset-1 focus:outline-accent-text disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
);
