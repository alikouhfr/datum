"use client";

import type { KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconChevronDown } from "@tabler/icons-react";
import { cn } from "@datum/ui";
import type { MarketOption } from "@/types/market";

export type MarketPickerProps = {
  markets: MarketOption[];
  current: string;
};

// Listbox pattern: focus stays on the trigger, aria-activedescendant marks the
// highlighted option, Enter chooses, Escape closes. The choice writes the remember
// cookie the root resolver reads and navigates to that market's home.
export const MarketPicker = ({ markets, current }: MarketPickerProps) => {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => {
    const index = markets.findIndex((market) => market.code === current);
    return index >= 0 ? index : 0;
  });

  const currentMarket = markets.find((market) => market.code === current) ?? markets[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const choose = (code: string) => {
    document.cookie = `datum_market=${code}; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
    if (code !== current) router.push(`/${code}`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + step + markets.length) % markets.length);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const option = markets[activeIndex];
      if (option) choose(option.code);
    }
  };

  const activeMarket = markets[activeIndex];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="market-listbox"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onKeyDown}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-field border border-ink bg-raise px-3 text-[14px] [font-weight:520] text-ink"
      >
        {currentMarket?.code.toUpperCase()}
        <b className="data text-[12px] font-normal text-ink-3">· {currentMarket?.currencyLabel}</b>
        <IconChevronDown
          size={16}
          stroke={1.75}
          aria-hidden
          className={cn("text-ink-3 transition-transform duration-150", open && "rotate-180")}
        />
      </button>

      {open ? (
        <ul
          id="market-listbox"
          role="listbox"
          aria-label="Market"
          aria-activedescendant={activeMarket ? `market-option-${activeMarket.code}` : undefined}
          tabIndex={-1}
          className="absolute end-0 z-50 mt-2 w-64 rounded-field border border-ink bg-raise"
        >
          {markets.map((market, index) => (
            <li
              key={market.code}
              id={`market-option-${market.code}`}
              role="option"
              aria-selected={market.code === current}
              onPointerEnter={() => setActiveIndex(index)}
              onClick={() => choose(market.code)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 border-b border-line px-3 py-2.5 text-[13.5px] last:border-b-0",
                index === activeIndex && "bg-sheet",
                market.code === current && "[font-weight:560]",
              )}
            >
              <span>{market.name}</span>
              <span className="data text-ink-3">
                {market.code.toUpperCase()} · {market.currencyLabel}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
