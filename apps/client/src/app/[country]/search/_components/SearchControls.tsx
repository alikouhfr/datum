"use client";

import type { ChangeEvent, FormEvent, ReactElement } from "react";
import { useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { DealType, PropertyFilters, PropertySort } from "@datum/contracts";
import { Button, Checkbox, Field, Input, Segmented, Select, buttonClass } from "@datum/ui";
import { buildSearchHref, parseCount } from "../_lib/searchUrl";
import type { PriceMajor } from "../_lib/searchData";
import type { SearchControlsProps } from "./searchControls.types";

const BEDROOM_OPTIONS = [
  { value: "", label: "Any" },
  { value: "1", label: "1+" },
  { value: "2", label: "2+" },
  { value: "3", label: "3+" },
  { value: "4", label: "4+" },
];

// Filters live in the URL. Selects, chips and the model switch commit immediately;
// text, area and price fields commit on submit. Everything rebuilds one canonical href.
export const SearchControls = ({
  marketCode,
  currencyLabel,
  minorUnits,
  filters,
  districts,
  dealOptions,
  sortOptions,
  priceMajor,
  hasActiveFilters,
}: SearchControlsProps): ReactElement => {
  const router = useRouter();
  const [q, setQ] = useState(filters.q ?? "");
  const [minArea, setMinArea] = useState(filters.minArea != null ? String(filters.minArea) : "");
  const [maxArea, setMaxArea] = useState(filters.maxArea != null ? String(filters.maxArea) : "");
  const [minPrice, setMinPrice] = useState(priceMajor.min);
  const [maxPrice, setMaxPrice] = useState(priceMajor.max);

  // Adjust local text state when the URL props change (back button, Clear filters):
  // the render-phase reset pattern React documents for derived state, no effect needed.
  const syncSignature = JSON.stringify([
    filters.q ?? "",
    filters.minArea ?? "",
    filters.maxArea ?? "",
    priceMajor.min,
    priceMajor.max,
  ]);
  const [syncedSignature, setSyncedSignature] = useState(syncSignature);
  if (syncedSignature !== syncSignature) {
    setSyncedSignature(syncSignature);
    setQ(filters.q ?? "");
    setMinArea(filters.minArea != null ? String(filters.minArea) : "");
    setMaxArea(filters.maxArea != null ? String(filters.maxArea) : "");
    setMinPrice(priceMajor.min);
    setMaxPrice(priceMajor.max);
  }

  const go = (next: PropertyFilters, price: PriceMajor = { min: minPrice, max: maxPrice }): void => {
    router.push(buildSearchHref(marketCode, next, price, minorUnits), { scroll: false });
  };

  const applyText = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    go(
      {
        ...filters,
        q: q.trim() ? q.trim() : undefined,
        minArea: parseCount(minArea),
        maxArea: parseCount(maxArea),
      },
      { min: minPrice, max: maxPrice },
    );
  };

  return (
    <section aria-label="Filters" className="border-y border-line py-4">
      <form onSubmit={applyText} role="search" aria-label="Filter listings" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Segmented
            label="Deal type"
            options={dealOptions}
            value={filters.deal ?? "ALL"}
            onValueChange={(value) =>
              go({ ...filters, deal: value === "ALL" ? undefined : (value as DealType) })
            }
          />
          <div className="flex items-center gap-3">
            <label htmlFor="f-sort" className="text-[12px] text-ink-3">
              Sort
            </label>
            <Select
              id="f-sort"
              value={filters.sort ?? "newest"}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                go({ ...filters, sort: event.target.value as PropertySort })
              }
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search text" htmlFor="f-q" className="sm:col-span-2">
            <Input
              id="f-q"
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Street, neighbourhood or ref"
            />
          </Field>
          <Field label="District" htmlFor="f-district">
            <Select
              id="f-district"
              value={filters.district ?? ""}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                go({ ...filters, district: event.target.value || undefined })
              }
            >
              <option value="">All districts</option>
              {districts.map((district) => (
                <option key={district.slug} value={district.slug}>
                  {district.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Bedrooms" htmlFor="f-beds">
            <Select
              id="f-beds"
              value={filters.bedrooms != null ? String(filters.bedrooms) : ""}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                go({
                  ...filters,
                  bedrooms: event.target.value ? Number(event.target.value) : undefined,
                })
              }
            >
              {BEDROOM_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Area from (m²)" htmlFor="f-min-area">
            <Input
              id="f-min-area"
              type="number"
              min={0}
              inputMode="numeric"
              value={minArea}
              onChange={(event) => setMinArea(event.target.value)}
            />
          </Field>
          <Field label="Area to (m²)" htmlFor="f-max-area">
            <Input
              id="f-max-area"
              type="number"
              min={0}
              inputMode="numeric"
              value={maxArea}
              onChange={(event) => setMaxArea(event.target.value)}
            />
          </Field>
          <Field label={`Price from (${currencyLabel})`} htmlFor="f-min-price">
            <Input
              id="f-min-price"
              inputMode="decimal"
              autoComplete="off"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
            />
          </Field>
          <Field label={`Price to (${currencyLabel})`} htmlFor="f-max-price">
            <Input
              id="f-max-price"
              inputMode="decimal"
              autoComplete="off"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Checkbox
            checked={filters.model ?? false}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              go({ ...filters, model: event.target.checked ? true : undefined })
            }
          >
            Has 3D model
          </Checkbox>
          <Button type="submit" variant="primary" size="sm">
            Apply
          </Button>
          {hasActiveFilters ? (
            <NextLink
              href={`/${marketCode}/search`}
              className={buttonClass({ variant: "quiet", size: "sm" })}
            >
              Clear filters
            </NextLink>
          ) : null}
        </div>
      </form>
    </section>
  );
};
