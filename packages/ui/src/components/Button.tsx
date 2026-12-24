import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { cn } from "../lib/cn";

export type ButtonVariant = "default" | "primary" | "quiet";
export type ButtonSize = "md" | "sm";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-field text-[14px] [font-stretch:102%] [font-weight:560] no-underline transition-colors duration-150 active:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40";

const variants: Record<ButtonVariant, string> = {
  default:
    "border border-ink bg-transparent text-ink hover:bg-ink hover:text-paper",
  primary:
    "border border-accent bg-accent text-accent-ink hover:border-accent-hi hover:bg-accent-hi active:border-accent-lo active:bg-accent-lo active:text-raise",
  quiet:
    "border border-transparent bg-transparent px-2 text-ink hover:underline hover:underline-offset-[3px]",
};

const sizes: Record<ButtonSize, string> = {
  md: "h-10 px-4",
  sm: "h-8 px-3 text-[13px]",
};

export type ButtonClassOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
};

export const buttonClass = ({
  variant = "default",
  size = "md",
  block = false,
  className,
}: ButtonClassOptions = {}): string =>
  cn(
    base,
    variants[variant],
    variant === "quiet"
      ? size === "sm"
        ? "h-8 px-2 text-[13px]"
        : "h-10"
      : sizes[size],
    block && "w-full",
    className,
  );

export type ButtonProps = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    block?: boolean;
  }
>;

export const Button = ({
  variant = "default",
  size = "md",
  block = false,
  className,
  type = "button",
  ...props
}: ButtonProps) => (
  <button type={type} className={buttonClass({ variant, size, block, className })} {...props} />
);
