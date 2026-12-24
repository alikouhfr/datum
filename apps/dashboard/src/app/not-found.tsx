import type { ReactElement } from "react";
import Link from "next/link";

const NotFound = (): ReactElement => (
  <main className="grid min-h-svh place-items-center px-4 py-12">
    <div className="w-full max-w-[440px]">
      <p className="label m-0">Datum office</p>
      <h1 className="d2 mt-1.5">This page is not in your agency</h1>
      <p className="small mt-2">
        The listing or page you asked for does not exist for the agency account you are signed in with.
      </p>
      <Link href="/" className="mt-6 inline-block text-[13px] text-ink underline underline-offset-4">
        Back to the overview
      </Link>
    </div>
  </main>
);

export default NotFound;
