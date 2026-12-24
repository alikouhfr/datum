"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Field, Input, Textarea } from "@datum/ui";
import { submitInquiry } from "../_lib/inquiryAction";
import { INITIAL_INQUIRY_STATE } from "../_lib/inquiryAction.types";
import type { InquiryPanelProps } from "./inquiryPanel.types";

export const InquiryPanel = ({
  agencyName,
  countryCode,
  listingRef,
  address,
}: InquiryPanelProps): ReactElement => {
  const [state, formAction, pending] = useActionState(submitInquiry, INITIAL_INQUIRY_STATE);

  if (state.status === "success") {
    return (
      <section aria-labelledby="inquiry-h" className="border-t border-ink pt-6">
        <p className="label">Inquiry</p>
        <div role="status">
          <h2 id="inquiry-h" className="d3 mt-2 mb-2">
            Inquiry sent
          </h2>
          <p className="small m-0 max-w-[46ch]">
            {agencyName} has your message about {address} and will call you on{" "}
            <span className="data">{state.phone}</span>.
          </p>
        </div>
      </section>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <section aria-labelledby="inquiry-h" className="border-t border-ink pt-6">
      <p className="label">Inquiry</p>
      <h2 id="inquiry-h" className="d3 mt-2 mb-4">
        Ask {agencyName} about this listing
      </h2>
      <form action={formAction} className="flex max-w-[560px] flex-col gap-4">
        <input type="hidden" name="country" value={countryCode} />
        <input type="hidden" name="ref" value={listingRef} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="inq-name" error={errors?.name}>
            <Input id="inq-name" name="name" autoComplete="name" required />
          </Field>
          <Field label="Phone" htmlFor="inq-phone" error={errors?.phone}>
            <Input
              id="inq-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+98 912 000 0000"
              required
            />
          </Field>
        </div>
        <Field label="Email (optional)" htmlFor="inq-email" error={errors?.email}>
          <Input id="inq-email" name="email" type="email" autoComplete="email" />
        </Field>
        <Field
          label="Message"
          htmlFor="inq-message"
          error={errors?.message}
          hint="Tell the agent when you can visit, or what you want to know."
        >
          <Textarea id="inq-message" name="message" required />
        </Field>
        {state.status === "error" && state.message ? (
          <p role="alert" className="m-0 text-[13px] text-danger">
            {state.message}
          </p>
        ) : null}
        <div>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Sending…" : "Send inquiry"}
          </Button>
        </div>
        <p className="small m-0">Your details go to {agencyName} only, for this listing.</p>
      </form>
    </section>
  );
};
