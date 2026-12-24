"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ReactElement } from "react";
import type { LocalSavedProps } from "./accountForms.types";

const SAVED_KEY = "datum:saved";
const COMPARE_KEY = "datum:compare";

export const LocalSaved = ({ country }: LocalSavedProps): ReactElement | null => {
  const [refs, setRefs] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "[]") as unknown;
        const compared = JSON.parse(window.localStorage.getItem(COMPARE_KEY) ?? "[]") as unknown;
        setRefs(Array.isArray(saved) ? saved.filter((entry): entry is string => typeof entry === "string") : []);
        setCompare(Array.isArray(compared) ? compared.filter((entry): entry is string => typeof entry === "string") : []);
      } catch {
        setRefs([]);
        setCompare([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (refs.length === 0 && compare.length === 0) return null;
  return (
    <section className="mt-8 border-t border-line pt-5">
      <h2 className="d3 m-0">Saved on this device</h2>
      <p className="small mt-1 max-w-[64ch]">
        Kept in this browser only. Sign in with your phone and the saved listings move into your account.
      </p>
      {refs.length > 0 ? (
        <ul className="m-0 mt-3 flex flex-wrap gap-x-4 gap-y-1.5 p-0 text-[13.5px]">
          {refs.map((ref) => (
            <li key={ref} className="list-none">
              <Link href={`/${country}/property/${ref}`} className="data text-ink underline underline-offset-[3px]">
                {ref}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {compare.length > 0 ? (
        <p className="small m-0 mt-2">
          <Link href={`/${country}/compare?refs=${compare.join(",")}`} className="text-ink underline underline-offset-[3px]">
            Compare {compare.length} saved {compare.length === 1 ? "listing" : "listings"}
          </Link>
        </p>
      ) : null}
    </section>
  );
};
