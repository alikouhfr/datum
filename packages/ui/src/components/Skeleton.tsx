import { cn } from "../lib/cn";

export type SkeletonProps = {
  className?: string;
};

export const Skeleton = ({ className }: SkeletonProps) => (
  <div aria-hidden className={cn("rounded-field bg-line/60 motion-safe:animate-pulse", className)} />
);
