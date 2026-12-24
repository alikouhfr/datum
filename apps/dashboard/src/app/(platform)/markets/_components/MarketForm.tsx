"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Field, Input, Select } from "@datum/ui";
import { DEAL_LABELS } from "@/shared/lib/listing";
import { saveMarketAction } from "../../_lib/platformActions";
import { EMPTY_PLATFORM_STATE } from "../../_lib/platformForm";
import type { MarketFormProps } from "./marketForm.types";

export const MarketForm = ({ market }: MarketFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveMarketAction, EMPTY_PLATFORM_STATE);
  const deals = Object.keys(DEAL_LABELS) as Array<keyof typeof DEAL_LABELS>;

  return (
    <form action={formAction} className="border-t border-ink pt-4">
      <input type="hidden" name="marketId" value={market.id} />
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3">
        <h2 className="d3 m-0">
          {market.name} <span className="data text-[13px] text-ink-3">· {market.code.toUpperCase()}</span>
        </h2>
        <p className="small m-0">
          {market.listingsCount} {market.listingsCount === 1 ? "listing" : "listings"} ·{" "}
          {market.isActive ? "active in the picker" : "hidden from the picker"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Currency code" htmlFor={`m-${market.id}-currency`}>
          <Input id={`m-${market.id}-currency`} name="currency" required maxLength={3} defaultValue={market.currency} />
        </Field>
        <Field label="Currency label" htmlFor={`m-${market.id}-currencyLabel`}>
          <Input id={`m-${market.id}-currencyLabel`} name="currencyLabel" required defaultValue={market.currencyLabel} />
        </Field>
        <Field label="Minor units" htmlFor={`m-${market.id}-minor`} hint="0 for Toman, 2 for lira">
          <Input id={`m-${market.id}-minor`} name="currencyMinorUnits" inputMode="numeric" required defaultValue={market.currencyMinorUnits} />
        </Field>
        <Field label="Picker order" htmlFor={`m-${market.id}-position`}>
          <Input id={`m-${market.id}-position`} name="position" inputMode="numeric" required defaultValue={market.position} />
        </Field>
        <Field label="Default locale" htmlFor={`m-${market.id}-locale`} hint="e.g. fa-IR or tr-TR">
          <Input id={`m-${market.id}-locale`} name="defaultLocale" required defaultValue={market.defaultLocale} />
        </Field>
        <Field label="Direction" htmlFor={`m-${market.id}-direction`}>
          <Select id={`m-${market.id}-direction`} name="direction" defaultValue={market.direction}>
            <option value="RTL">RTL</option>
            <option value="LTR">LTR</option>
          </Select>
        </Field>
        <Field label="Map provider" htmlFor={`m-${market.id}-map`} hint="Empty uses the keyless CARTO Positron style">
          <Input id={`m-${market.id}-map`} name="mapProvider" defaultValue={market.mapProvider ?? ""} />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] [font-weight:500] text-ink-3">Availability</span>
          <label className="inline-flex h-10 items-center gap-2 text-[14px] text-ink">
            <input type="checkbox" name="isActive" defaultChecked={market.isActive} className="size-4 accent-ink" />
            Active in the picker
          </label>
        </div>
      </div>

      <fieldset className="mt-4 border-0 p-0">
        <legend className="text-[12px] [font-weight:500] text-ink-3">Enabled deal types</legend>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          {deals.map((deal) => (
            <label key={deal} className="inline-flex items-center gap-2 text-[14px] text-ink">
              <input
                type="checkbox"
                name="enabledDealTypes"
                value={deal}
                defaultChecked={market.enabledDealTypes.includes(deal)}
                className="size-4 accent-ink"
              />
              {DEAL_LABELS[deal]}
            </label>
          ))}
        </div>
      </fieldset>

      {state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok
              ? "m-0 mt-4 border border-ok/40 bg-ok/10 px-3 py-2 text-[13px] text-ok"
              : "m-0 mt-4 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger"
          }
        >
          {state.message}
        </p>
      ) : null}

      <div className="mt-4">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save market"}
        </Button>
      </div>
    </form>
  );
};
