import type { PropsWithChildren, ReactNode } from "react";
import { cn } from "../lib/cn";

export type EmptyStateProps = PropsWithChildren<{
  title: string;
  action?: ReactNode;
  className?: string;
}>;

export const EmptyState = ({ title, children, action, className }: EmptyStateProps) => (
  <div className={cn("border-t border-ink py-8", className)}>
    <p className="d3 mb-1.5">{title}</p>
    {children ? <div className="small max-w-[56ch]">{children}</div> : null}
    {action ? <div className="mt-4">{action}</div> : null}
  </div>
);
