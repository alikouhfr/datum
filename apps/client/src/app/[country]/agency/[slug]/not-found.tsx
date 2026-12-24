import type { ReactElement } from "react";
import NextLink from "next/link";
import { Brand, buttonClass } from "@datum/ui";

const NotFound = (): ReactElement => (
  <main className="page flex min-h-svh flex-1 flex-col justify-center py-16">
    <Brand href="/" />
    <p className="label mt-10">404 · Agency</p>
    <h1 className="d2 mt-2">This agency is not listed in this market</h1>
    <p className="lead mt-3">
      The agency address is unknown, or the agency does not operate in this market. Published
      listings stay reachable from search.
    </p>
    <div className="mt-7">
      <NextLink href="/" className={buttonClass({ variant: "primary" })}>
        Go to the home market
      </NextLink>
    </div>
  </main>
);

export default NotFound;
