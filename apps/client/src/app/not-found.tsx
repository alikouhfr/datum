import type { Metadata } from "next";
import NextLink from "next/link";
import { Brand, buttonClass } from "@datum/ui";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

const NotFound = () => (
  <main className="page flex min-h-svh flex-1 flex-col justify-center py-16">
    <Brand href="/" />
    <p className="label mt-10">404</p>
    <h1 className="d2 mt-2">This page does not exist</h1>
    <p className="lead mt-3">
      The address is unknown, or the page is not available in this market. Go back to the home
      market to pick another one.
    </p>
    <div className="mt-7">
      <NextLink href="/" className={buttonClass({ variant: "primary" })}>
        Go to the home market
      </NextLink>
    </div>
  </main>
);

export default NotFound;
