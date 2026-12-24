"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { publishListingAction } from "../../_lib/listingActions";
import type { PublishFormProps } from "./editorForms.types";

export const PublishForm = ({ refCode, ready, fixHref }: PublishFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(publishListingAction, EMPTY_LISTING_STATE);

  return (
    <form action={formAction} className="mt-5 flex flex-col items-start gap-3">
      <input type="hidden" name="ref" value={refCode} />
      {state.message ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant={ready ? "primary" : "default"} disabled={!ready || pending}>
        {pending ? "Publishing…" : "Publish listing"}
      </Button>
      {!ready ? (
        <p className="small m-0">
          Clear the blocked checks, then publish — the listing stays a draft until then.
          {fixHref ? (
            <>
              {" "}
              <Link href={fixHref} className="text-ink underline underline-offset-[3px]">
                Go to the step that needs work
              </Link>
            </>
          ) : null}
        </p>
      ) : (
        <p className="small m-0">Publishing makes the listing visible on the market at its public address.</p>
      )}
    </form>
  );
};
