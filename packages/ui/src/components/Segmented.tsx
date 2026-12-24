"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "../lib/cn";

export type SegmentedOption = {
  value: string;
  label: string;
  href?: string;
};

export type SegmentedProps = {
  label: string;
  options: SegmentedOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size?: "md" | "sm";
  className?: string;
};

const itemBase =
  "inline-flex items-center gap-1.5 border-s border-line px-3.5 text-[13px] [font-weight:520] text-ink-2 no-underline first:border-s-0 hover:text-ink aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:hover:bg-ink aria-pressed:hover:text-paper";
const itemPressed = "bg-ink text-paper hover:bg-ink hover:text-paper";
const itemSize = {
  md: "h-9",
  sm: "h-[30px] px-[11px] text-[12.5px]",
};

export const Segmented = ({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  size = "md",
  className,
}: SegmentedProps) => {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const active = value ?? inner;

  const select = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex rounded-field border border-line-strong bg-raise", className)}
    >
      {options.map((option) => {
        const pressed = option.value === active;
        const classes = cn(itemBase, itemSize[size]);
        if (option.href) {
          return (
            <Link
              key={option.value}
              href={option.href}
              aria-current={pressed ? "true" : undefined}
              className={cn(classes, pressed && itemPressed)}
            >
              {option.label}
            </Link>
          );
        }
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => select(option.value)}
            className={classes}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
