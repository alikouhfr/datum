"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Input } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { saveModelLabelsAction } from "../../_lib/listingActions";
import type { ModelLabelsFormProps } from "./editorForms.types";

export const ModelLabelsForm = ({ refCode, levels }: ModelLabelsFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveModelLabelsAction, EMPTY_LISTING_STATE);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="ref" value={refCode} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-ink text-[12px] text-ink-3">
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Floor</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Node</th>
              <th className="py-2 pe-4 font-normal">Storey label on the public stage</th>
              <th className="whitespace-nowrap py-2 pe-4 font-normal">Units</th>
              <th className="whitespace-nowrap py-2 font-normal text-end">Area</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {levels.map((level) => (
              <tr key={level.id}>
                <td className="data py-2.5 pe-4 text-[12.5px] text-ink-3">
                  {String(level.levelIndex).padStart(2, "0")}
                </td>
                <td className="data whitespace-nowrap py-2.5 pe-4 text-[12.5px] text-ink-2">{level.nodeName}</td>
                <td className="py-2 pe-4">
                  <label htmlFor={`label-${level.levelIndex}`} className="sr-only">
                    Storey label for floor {level.levelIndex}
                  </label>
                  <Input
                    id={`label-${level.levelIndex}`}
                    name={`label-${level.levelIndex}`}
                    required
                    maxLength={80}
                    defaultValue={level.storeyLabel}
                  />
                </td>
                <td className="data py-2.5 pe-4 text-[12.5px]">
                  {level.unitsCount != null ? level.unitsCount : "—"}
                </td>
                <td className="data whitespace-nowrap py-2.5 text-end text-[12.5px]">
                  {level.areaM2 != null ? `${level.areaM2} m²` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {state.message ? (
        <p role="alert" className="small m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save labels"}
        </Button>
        <p className="small m-0">The client stage shows these names in its floor bar and readout.</p>
      </div>
    </form>
  );
};
