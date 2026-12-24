"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button } from "@datum/ui";
import { saveSearchAction } from "../../account/_lib/accountActions";
import { EMPTY_ACCOUNT_STATE } from "../../account/_lib/accountForm";
import type { SaveSearchFormProps } from "./saveSearchForm.types";

export const SaveSearchForm = ({ country, query }: SaveSearchFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveSearchAction, EMPTY_ACCOUNT_STATE);
  return (
    <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="country" value={country} />
      <input type="hidden" name="query" value={query} />
      <div className="flex min-w-[220px] flex-col gap-1.5">
        <label htmlFor="saved-search-label" className="text-[12px] [font-weight:500] text-ink-3">
          Save this search as
        </label>
        <input
          id="saved-search-label"
          name="label"
          required
          minLength={2}
          maxLength={120}
          placeholder="e.g. Two-bed rentals in Vanak"
          className="h-10 w-full rounded-field border border-line-strong bg-raise px-3 text-[14px] text-ink"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save search"}
      </Button>
      {state.message ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={state.status === "error" ? "small m-0 text-danger" : "small m-0 text-ok"}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
};
