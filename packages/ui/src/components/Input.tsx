import type { InputHTMLAttributes } from "react";
import { cn } from "../lib/cn";

export const inputClass =
  "h-10 w-full rounded-field border border-line-strong bg-raise px-3 text-[14px] text-ink placeholder:text-ink-3 hover:border-ink-2 focus:border-ink focus:outline-2 focus:outline-offset-1 focus:outline-accent-text disabled:cursor-not-allowed disabled:opacity-50";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = ({ className, ...props }: InputProps) => (
  <input className={cn(inputClass, className)} {...props} />
);
