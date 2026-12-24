import type { ReactElement } from "react";
import type { SpecRowProps } from "./specRow.types";

export const SpecRow = ({ label, children }: SpecRowProps): ReactElement => (
  <div className="grid grid-cols-1 items-baseline gap-1 border-b border-line py-3 min-[701px]:grid-cols-[160px_minmax(0,1fr)] min-[701px]:gap-4">
    <span className="label">{label}</span>
    <span className="text-[14px] leading-[1.5] text-ink-2">{children}</span>
  </div>
);
