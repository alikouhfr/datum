"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useRouter } from "next/navigation";
import { mergeFavoritesAction } from "../_lib/accountActions";
import type { MergeSavedProps } from "./accountForms.types";

const SAVED_KEY = "datum:saved";

// On sign-in the saved refs kept in localStorage are merged into the account once, then the
// local list is cleared; the page refreshes so the server-rendered saved list is authoritative.
export const MergeSaved = ({ country }: MergeSavedProps): ReactElement | null => {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let refs: string[] = [];
    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      refs = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      refs = [];
    }
    if (!Array.isArray(refs) || refs.length === 0) return;
    void mergeFavoritesAction(country, refs).then((result) => {
      window.localStorage.removeItem(SAVED_KEY);
      setMessage(`Merged ${result.refs.length} saved ${result.refs.length === 1 ? "listing" : "listings"} into your account.`);
      router.refresh();
    });
  }, [country, router]);

  if (!message) return null;
  return (
    <p role="status" className="m-0 border border-ok/40 bg-ok/10 px-3 py-2 text-[13px] text-ok">
      {message}
    </p>
  );
};
