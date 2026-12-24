import type { ReactElement } from "react";
import type { SwatchProps } from "./swatch.types";

export const Swatch = ({ label, hex, role, bg, fg, border, children }: SwatchProps): ReactElement => (
  <div className="border-b border-line py-4 pe-4">
    <div
      className="data mb-2.5 grid h-20 place-items-center border px-2 text-center"
      style={{ background: bg, color: fg, borderColor: border ?? "var(--ink)" }}
    >
      {children}
    </div>
    <h3 className="m-0 mb-0.5 text-[14px] [font-weight:600]">{label}</h3>
    <p className="m-0 text-[12px] text-ink-3">
      {hex} · {role}
    </p>
  </div>
);
