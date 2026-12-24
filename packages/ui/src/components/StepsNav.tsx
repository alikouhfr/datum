import { cn } from "../lib/cn";

export type StepState = "todo" | "current" | "done";

export type StepItem = {
  label: string;
  href?: string;
  meta?: string;
  state?: StepState;
};

export type StepsNavProps = {
  items: StepItem[];
  label: string;
  className?: string;
};

export const StepsNav = ({ items, label, className }: StepsNavProps) => (
  <nav aria-label={label} className={cn("border-s border-line", className)}>
    <ol className="m-0 list-none p-0">
      {items.map((item) => {
        const state = item.state ?? "todo";
        const classes = cn(
          "flex items-center gap-2.5 border-s-2 border-transparent px-3 py-2.5 text-[13.5px] text-ink-2 no-underline -ms-px",
          item.href ? "hover:text-ink" : "cursor-default",
          state === "current" && "border-s-ink text-ink [font-weight:520]",
        );
        const inner = (
          <>
            <i
              aria-hidden
              className={cn(
                "size-2 shrink-0 border",
                state === "done" && "border-ink bg-ink",
                state === "current" && "border-accent bg-accent",
                state === "todo" && "border-line-strong",
              )}
            />
            <span>{item.label}</span>
            {item.meta ? (
              <b className="data ms-auto text-[11px] font-normal text-ink-3">{item.meta}</b>
            ) : null}
          </>
        );
        return (
          <li key={item.label}>
            {item.href ? (
              <a
                href={item.href}
                aria-current={state === "current" ? "page" : undefined}
                className={classes}
              >
                {inner}
              </a>
            ) : (
              <span aria-current={state === "current" ? "step" : undefined} className={classes}>
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);
