import type { AnchorHTMLAttributes, PropsWithChildren } from "react";
import { cn } from "../lib/cn";

export type LinkVariant = "default" | "accent" | "quiet";

const variants: Record<LinkVariant, string> = {
  default:
    "underline decoration-line-strong decoration-1 underline-offset-[3px] hover:decoration-ink",
  accent: "text-accent-text underline decoration-current decoration-1 underline-offset-[3px]",
  quiet: "border-b border-line-strong pb-px no-underline hover:border-ink",
};

export type LinkClassOptions = {
  variant?: LinkVariant;
  className?: string;
};

export const linkClass = ({ variant = "default", className }: LinkClassOptions = {}): string =>
  cn(variants[variant], className);

export type LinkProps = PropsWithChildren<
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    variant?: LinkVariant;
  }
>;

// Plain anchor for static hrefs; apps use linkClass() on next/link.
export const Link = ({ variant = "default", className, children, ...props }: LinkProps) => (
  <a className={linkClass({ variant, className })} {...props}>
    {children}
  </a>
);
