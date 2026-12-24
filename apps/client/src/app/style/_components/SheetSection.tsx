import type { ReactElement } from "react";
import type { SheetSectionProps } from "./sheetSection.types";

export const SheetSection = ({ id, title, note, children }: SheetSectionProps): ReactElement => (
  <section aria-labelledby={`${id}-h`} className="pt-12">
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4 border-t border-ink pt-3">
      <h2
        id={`${id}-h`}
        className="m-0 text-[20px] tracking-[-0.01em] [font-stretch:106%] [font-weight:600]"
      >
        {title}
      </h2>
      <p className="small m-0">{note}</p>
    </div>
    {children}
  </section>
);
