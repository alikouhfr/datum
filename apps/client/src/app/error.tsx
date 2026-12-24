"use client";

import type { ReactElement } from "react";
import Link from "next/link";

const ErrorPage = ({ reset }: { error: Error & { digest?: string }; reset: () => void }): ReactElement => (
  <main className="page flex min-h-svh flex-1 flex-col justify-center py-16">
    <p className="label mt-10">500</p>
    <h1 className="d2 mt-2">This page could not be loaded</h1>
    <p className="lead mt-3">
      Something failed while preparing this page. Try again; if it keeps failing, come back to the home
      market.
    </p>
    <div className="mt-7 flex flex-wrap gap-3">
      <button
        type="button"
        onClick={reset}
        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-field border border-accent bg-accent px-4 text-[14px] [font-weight:560] text-accent-ink hover:bg-accent-hi"
      >
        Try again
      </button>
      <Link
        href="/"
        className="inline-flex h-10 items-center justify-center rounded-field border border-line-strong bg-raise px-4 text-[14px] [font-weight:560] text-ink no-underline hover:border-ink"
      >
        Go to the home market
      </Link>
    </div>
  </main>
);

export default ErrorPage;
