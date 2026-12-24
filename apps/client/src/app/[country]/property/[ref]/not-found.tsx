import type { ReactElement } from "react";
import NextLink from "next/link";
import { Brand, buttonClass } from "@datum/ui";

const NotFound = (): ReactElement => (
  <main className="page flex min-h-svh flex-1 flex-col justify-center py-16">
    <Brand href="/" />
    <p className="label mt-10">404 · Listing</p>
    <h1 className="d2 mt-2">This listing is not available</h1>
    <p className="lead mt-3">
      It may be a draft, in another market, or withdrawn by the agency. Published listings stay
      reachable from search.
    </p>
    <div className="mt-7">
      <NextLink href="/" className={buttonClass({ variant: "primary" })}>
        Go to the home market
      </NextLink>
    </div>
  </main>
);

export default NotFound;
