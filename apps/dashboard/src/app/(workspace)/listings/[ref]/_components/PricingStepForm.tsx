"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Field, Input, Textarea } from "@datum/ui";
import { DEAL_LABELS } from "@/shared/lib/listing";
import { pricingDefaults } from "../../_lib/editorModel";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { savePricingAction } from "../../_lib/listingActions";
import type { PricingStepProps } from "./editorForms.types";

export const PricingStepForm = ({ record, minorUnits, currencyLabel }: PricingStepProps): ReactElement => {
  const [state, formAction, pending] = useActionState(savePricingAction, EMPTY_LISTING_STATE);
  const defaults = pricingDefaults(record, minorUnits);
  const error = state.fieldErrors;
  const isSale = record.dealType === "SALE" || record.dealType === "PRE_SALE";
  const isRent = record.dealType === "RENT";
  const isExchange = record.dealType === "EXCHANGE";

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="ref" value={record.ref} />
      <input type="hidden" name="dealType" value={record.dealType} />
      <p className="small m-0 sm:col-span-2">
        Deal type <b className="[font-weight:560] text-ink">{DEAL_LABELS[record.dealType]}</b> — amounts in {currencyLabel}.
        {isSale ? " Price per m² is derived from the price and the area when you save." : null}
      </p>

      {isSale ? (
        <Field label={`Sale price (${currencyLabel})`} htmlFor="pricing-priceAmount" error={error["priceAmount"]} className="sm:col-span-2">
          <Input id="pricing-priceAmount" name="priceAmount" inputMode="decimal" defaultValue={defaults.priceAmount} placeholder="17,800,000,000" />
        </Field>
      ) : null}

      {isRent ? (
        <>
          <Field label={`Deposit (${currencyLabel})`} htmlFor="pricing-depositAmount" error={error["depositAmount"]}>
            <Input id="pricing-depositAmount" name="depositAmount" inputMode="decimal" defaultValue={defaults.depositAmount} placeholder="500,000,000" />
          </Field>
          <Field
            label={`Monthly rent (${currencyLabel})`}
            htmlFor="pricing-rentAmount"
            error={error["rentAmount"]}
            hint="Leave empty for a full deposit (رهن کامل)."
          >
            <Input id="pricing-rentAmount" name="rentAmount" inputMode="decimal" defaultValue={defaults.rentAmount} placeholder="30,000,000" />
          </Field>
        </>
      ) : null}

      {isExchange ? (
        <>
          <Field label="Exchange terms" htmlFor="pricing-exchangeNote" error={error["exchangeNote"]} hint="What the owner will accept in exchange" className="sm:col-span-2">
            <Textarea id="pricing-exchangeNote" name="exchangeNote" defaultValue={defaults.exchangeNote} />
          </Field>
          <Field label={`Cash difference (${currencyLabel})`} htmlFor="pricing-priceAmount" error={error["priceAmount"]} hint="Optional — leave empty for a straight swap" className="sm:col-span-2">
            <Input id="pricing-priceAmount" name="priceAmount" inputMode="decimal" defaultValue={defaults.priceAmount} placeholder="2,400,000,000" />
          </Field>
        </>
      ) : null}

      <Field label={`Monthly service charge (${currencyLabel})`} htmlFor="pricing-serviceChargeAmount" error={error["serviceChargeAmount"]} hint="Optional">
        <Input id="pricing-serviceChargeAmount" name="serviceChargeAmount" inputMode="decimal" defaultValue={defaults.serviceChargeAmount} placeholder="1,200,000" />
      </Field>

      {state.message ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger sm:col-span-2">
          {state.message}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save pricing"}
        </Button>
      </div>
    </form>
  );
};
