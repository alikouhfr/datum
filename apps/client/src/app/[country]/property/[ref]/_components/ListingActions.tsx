"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ReactElement } from "react";
import type { ListingActionsProps } from "./listingActions.types";

const SAVED_KEY = "datum:saved";
const COMPARE_KEY = "datum:compare";

const readList = (key: string): string[] => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
};

export const ListingActions = ({ marketCode, cardRef }: ListingActionsProps): ReactElement => {
  const [saved, setSaved] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setSaved(readList(SAVED_KEY).includes(cardRef));
      setCompare(readList(COMPARE_KEY));
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [cardRef]);

  const toggleSaved = (): void => {
    const current = readList(SAVED_KEY);
    const next = current.includes(cardRef) ? current.filter((ref) => ref !== cardRef) : [...current, cardRef];
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    setSaved(next.includes(cardRef));
  };

  const toggleCompare = (): void => {
    const current = readList(COMPARE_KEY);
    const next = current.includes(cardRef)
      ? current.filter((ref) => ref !== cardRef)
      : [...current, cardRef].slice(-4);
    window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    setCompare(next);
  };

  if (!ready) return <div className="h-8" />;

  const inCompare = compare.includes(cardRef);
  const compareHref = `/${marketCode}/compare?refs=${compare.join(",")}`;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={toggleSaved}
        aria-pressed={saved}
        className="h-9 rounded-field border border-line-strong bg-raise px-3 text-[13px] text-ink-2 hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
      >
        {saved ? "Saved" : "Save listing"}
      </button>
      <button
        type="button"
        onClick={toggleCompare}
        aria-pressed={inCompare}
        className="h-9 rounded-field border border-line-strong bg-raise px-3 text-[13px] text-ink-2 hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
      >
        {inCompare ? "In compare" : "Add to compare"}
      </button>
      {compare.length > 0 && (
        <Link href={compareHref} className="text-[13px] text-ink underline underline-offset-[3px]">
          Compare ({compare.length})
        </Link>
      )}
      <Link href={`/${marketCode}/account`} className="text-[13px] text-ink-2 underline underline-offset-[3px] hover:text-ink">
        Account
      </Link>
    </div>
  );
};
