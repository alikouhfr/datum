"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button } from "@datum/ui";
import { verifyOtpAction } from "../_lib/accountActions";
import { EMPTY_ACCOUNT_STATE } from "../_lib/accountForm";
import type { OtpVerifyFormProps } from "./accountForms.types";

export const OtpVerifyForm = ({ country, phone }: OtpVerifyFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(verifyOtpAction, EMPTY_ACCOUNT_STATE);
  return (
    <form action={formAction} className="flex max-w-[380px] flex-col gap-4">
      <input type="hidden" name="country" value={country} />
      <input type="hidden" name="phone" value={phone} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="account-code" className="text-[12px] [font-weight:500] text-ink-3">
          Code sent to <span className="data">{phone}</span>
        </label>
        <input
          id="account-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          placeholder="000000"
          className="h-10 w-full rounded-field border border-line-strong bg-raise px-3 font-mono text-[16px] tracking-[0.35em] text-ink"
        />
      </div>
      {state.status === "error" && state.message ? (
        <p role="alert" className="small m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Verifying…" : "Verify and sign in"}
        </Button>
        <a href={`/${country}/account`} className="text-[13px] text-ink underline underline-offset-[3px]">
          Use another number
        </a>
      </div>
      <p className="small m-0">
        Development builds use the logged SMS provider: the code is written to <span className="data">.storage/sms-dev.log</span>.
      </p>
    </form>
  );
};
