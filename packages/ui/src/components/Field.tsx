import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type FieldProps = {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

export const Field = ({ label, htmlFor, hint, error, className, children }: FieldProps) => (
  <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
    {label ? (
      <label htmlFor={htmlFor} className="text-[12px] [font-weight:500] text-ink-3">
        {label}
      </label>
    ) : null}
    {children}
    {error ? (
      <p role="alert" className="text-[12px] text-danger">
        {error}
      </p>
    ) : hint ? (
      <p className="text-[12px] text-ink-3">{hint}</p>
    ) : null}
  </div>
);
