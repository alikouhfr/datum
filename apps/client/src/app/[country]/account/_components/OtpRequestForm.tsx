"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button } from "@datum/ui";
import { requestOtpAction } from "../_lib/accountActions";
import { EMPTY_ACCOUNT_STATE } from "../_lib/accountForm";
import type { OtpRequestFormProps } from "./accountForms.types";

export const OtpRequestForm = ({ country }: OtpRequestFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(requestOtpAction, EMPTY_ACCOUNT_STATE);
  return (
    <form action={formAction} className="flex max-w-[380px] flex-col gap-4">
      <input type="hidden" name="country" value={country} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="account-phone" className="text-[12px] [font-weight:500] text-ink-3">
          Phone number
        </label>
        <input
          id="account-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          placeholder="+98 912 000 0000"
          className="h-10 w-full rounded-field border border-line-strong bg-raise px-3 text-[14px] text-ink"
        />
      </div>
      {state.status === "error" && state.message ? (
        <p role="alert" className="small m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Sending…" : "Send code"}
        </Button>
        <p className="small m-0">We text a six-digit code; it expires in five minutes.</p>
      </div>
    </form>
  );
};
