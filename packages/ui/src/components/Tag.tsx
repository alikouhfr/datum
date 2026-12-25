import type { PropsWithChildren } from "react";
import { cn } from "../lib/cn";

export type TagTone = "neutral" | "ok" | "warn" | "danger" | "accent" | "muted" | "stage";

export type TagProps = PropsWithChildren<{
  tone?: TagTone;
  plain?: boolean;
  solid?: boolean;
  className?: string;
}>;

const tones: Record<TagTone, string> = {
  neutral: "border-ink-2/30 bg-ink-2/10 text-ink-2",
  ok: "border-ok/30 bg-ok/10 text-ok",
  warn: "border-warn/30 bg-warn/10 text-warn",
  danger: "border-danger/30 bg-danger/10 text-danger",
  accent: "border-accent-text/30 bg-accent-text/10 text-accent-text",
  muted: "border-ink-3/30 bg-ink-3/10 text-ink-3",
  stage: "border-stage-accent/40 bg-stage-accent/10 text-stage-accent",
};

export const Tag = ({ children, tone = "neutral", plain = false, solid = false, className }: TagProps) => (
  <span
    className={cn(
      "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-field border px-[7px] text-[12px] leading-none [font-weight:520]",
      solid ? "border-ink bg-ink text-paper" : tones[tone],
      className,
    )}
  >
    {plain ? null : (
      <span aria-hidden className={cn("size-1.5 shrink-0", solid ? "bg-paper" : "bg-current")} />
    )}
    {children}
  </span>
);
