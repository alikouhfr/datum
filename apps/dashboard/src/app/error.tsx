"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { Brand, buttonClass } from "@datum/ui";

const ErrorPage = ({ reset }: { error: Error & { digest?: string }; reset: () => void }): ReactElement => (
  <main className="grid min-h-svh place-items-center px-4 py-12">
    <div className="w-full max-w-[430px]">
      <Brand href="/" />
      <p className="label mt-10">500</p>
      <h1 className="d2 mt-2">This page could not be loaded</h1>
      <p className="small mt-3">
        The dashboard hit an error while preparing this page. Try again; if it keeps failing,
        go back to the overview.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClass({ variant: "primary" })}>
          Try again
        </button>
        <Link href="/" className={buttonClass({ variant: "quiet" })}>
          Back to the overview
        </Link>
      </div>
    </div>
  </main>
);

export default ErrorPage;
