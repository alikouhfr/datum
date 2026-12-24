import type { ReactElement } from "react";
import NextLink from "next/link";
import { Button, Field, Input } from "@datum/ui";
import type { HomeHeroProps } from "./homeHero.types";

export const HomeHero = ({ market, published }: HomeHeroProps): ReactElement => (
  <section className="pt-16 pb-4">
    <p className="label">
      {market.name} · {market.currencyLabel}
    </p>
    <h1 className="d1 mt-3 max-w-[16ch]">The listing is a record, not a brochure.</h1>
    <p className="lead mt-5">
      {published > 0
        ? `${published} published listings in ${market.name}. Search by what is measured, open a listing, and read its deal terms, model state and entrance pin before you call.`
        : `${market.name} has no published listings yet. The seeded inventory lives in Iran.`}
    </p>

    <form
      action={`/${market.code}/search`}
      method="get"
      role="search"
      className="mt-7 flex max-w-[600px] flex-wrap items-end gap-2"
    >
      <Field label="Search the record" htmlFor="home-q" className="min-w-[220px] flex-1">
        <Input id="home-q" name="q" type="search" placeholder="Street, neighbourhood or ref" />
      </Field>
      <Button type="submit" variant="primary">
        Search
      </Button>
    </form>
    <p className="small mt-3">
      <NextLink
        href={`/${market.code}/search`}
        className="text-ink-2 underline underline-offset-[3px] hover:text-ink"
      >
        Or open filters and the map
      </NextLink>
    </p>
  </section>
);
