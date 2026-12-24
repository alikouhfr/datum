"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { formatFileSize } from "@datum/viewer/poster";
import { Button, Field, Input, Select } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { removeMediaAction, uploadMediaAction } from "../../_lib/listingActions";
import type { MediaStepProps } from "./editorForms.types";

export const MediaStepForm = ({ record, signedMedia }: MediaStepProps): ReactElement => {
  const [state, formAction, pending] = useActionState(uploadMediaAction, EMPTY_LISTING_STATE);
  const error = state.fieldErrors;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="media-list-h">
        <h3 id="media-list-h" className="label m-0 border-b border-ink pb-2 text-ink">
          Files on this listing ({record.media.length})
        </h3>
        {record.media.length === 0 ? (
          <p className="small mt-3 max-w-[58ch]">
            No photos or floor plans yet. Publishing needs at least one photo of the property.
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-line border-b border-line p-0">
            {record.media.map((media) => (
              <li key={media.id} className="flex items-center gap-4 py-3">
                <img
                  src={signedMedia[media.id] ?? ""}
                  alt={media.alt ?? `${media.kind === "FLOOR_PLAN" ? "Floor plan" : "Photo"} for ${record.ref}`}
                  className="h-16 w-24 shrink-0 rounded-field border border-line bg-sheet object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[13.5px] [font-weight:520]">
                    {media.kind === "FLOOR_PLAN" ? "Floor plan" : "Photo"}
                    {media.alt ? ` · ${media.alt}` : ""}
                  </p>
                  <p className="small m-0 mt-0.5">
                    <span className="data">{formatFileSize(media.sizeBytes)}</span> · {media.mimeType}
                  </p>
                </div>
                <form action={removeMediaAction}>
                  <input type="hidden" name="ref" value={record.ref} />
                  <input type="hidden" name="mediaId" value={media.id} />
                  <button type="submit" className="text-[13px] text-ink-2 underline underline-offset-4 hover:text-ink">
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="media-upload-h">
        <h3 id="media-upload-h" className="label m-0 border-b border-ink pb-2 text-ink">
          Add a file
        </h3>
        <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="ref" value={record.ref} />
          <Field label="Kind" htmlFor="media-kind">
            <Select id="media-kind" name="kind" defaultValue="PHOTO">
              <option value="PHOTO">Photo</option>
              <option value="FLOOR_PLAN">Floor plan</option>
            </Select>
          </Field>
          <Field label="Alt text" htmlFor="media-alt" hint="Optional — what the image shows">
            <Input id="media-alt" name="alt" defaultValue="" />
          </Field>
          <Field label="Image file" htmlFor="media-file" error={error["file"]} hint="JPEG, PNG or WebP · up to 6 MB" className="sm:col-span-2">
            <Input id="media-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="h-auto py-2" />
          </Field>
          {state.message ? (
            <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger sm:col-span-2">
              {state.message}
            </p>
          ) : null}
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? "Uploading…" : "Upload file"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
};
