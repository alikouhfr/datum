import type { ReactElement } from "react";
import { evaluateModelReport } from "@datum/core";
import { Tag } from "@datum/ui";
import { formatFileSize } from "@datum/viewer/poster";
import { formatDay } from "@/shared/lib/listing";
import { removeModelAction } from "../../_lib/listingActions";
import { ModelLabelsForm } from "./ModelLabelsForm";
import { ModelSettingsForm } from "./ModelSettingsForm";
import { ModelUploadForm } from "./ModelUploadForm";
import type { ModelStepProps } from "./editorForms.types";

const viewPreset = (defaultView: unknown): "exterior" | "street" | "plan" => {
  if (defaultView && typeof defaultView === "object" && "preset" in defaultView) {
    const preset = (defaultView as { preset?: unknown }).preset;
    if (preset === "exterior" || preset === "street" || preset === "plan") return preset;
  }
  return "exterior";
};

export const ModelStep = ({ record, modelUrls }: ModelStepProps): ReactElement => {
  const detail = record.modelDetail;

  if (!detail) {
    return (
      <div className="flex flex-col gap-6">
        <p className="small m-0 max-w-[68ch]">
          No 3D model is on this listing. Upload a binary GLB (v1 is untextured; storeys are nodes named
          L01_… and the building is 16 × 11 m unless you author to other dimensions). The pipeline
          validates it, Draco-compresses it and renders the poster and stills; a model is optional for
          publishing.
        </p>
        <section>
          <h3 className="d3 m-0 mb-3">Upload a model</h3>
          <ModelUploadForm refCode={record.ref} replace={false} />
        </section>
      </div>
    );
  }

  const report = evaluateModelReport({
    status: detail.status,
    triangles: detail.triangles,
    textureAtlases: detail.textureAtlases,
    textureMaxEdge: detail.textureMaxEdge,
    levelsCount: detail.levelsCount,
    posterKey: detail.posterKey,
    captureKeys: detail.captureKeys,
    fileSizeBytes: detail.fileSizeBytes,
  });
  const statusTone = detail.status === "READY" ? "ok" : detail.status === "FAILED" ? "danger" : "warn";
  const statusLabel = detail.status === "READY" ? "Ready" : detail.status === "FAILED" ? "Failed" : "Processing";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <p className="m-0 flex flex-wrap items-center gap-2 text-[13.5px]">
          <Tag tone={statusTone}>{statusLabel}</Tag>
          <span className="data">{detail.fileName}</span>
          <span className="small">
            r{detail.revision} · {formatFileSize(detail.fileSizeBytes)}
            {detail.uploadedByName ? ` · uploaded by ${detail.uploadedByName}` : ""}
          </span>
        </p>
        {detail.status === "PROCESSING" ? (
          <a href={`/listings/${record.ref}?step=model`} className="text-[13px] text-ink underline underline-offset-[3px]">
            Refresh status
          </a>
        ) : null}
      </div>

      {detail.status === "PROCESSING" ? (
        <p role="status" className="m-0 border border-warn/40 bg-warn/10 px-3 py-2 text-[13px] text-warn">
          The pipeline is still running for this file. Refresh in a moment to see the result.
        </p>
      ) : null}
      {detail.status === "FAILED" ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {detail.failureReason ?? "The model failed validation."}
        </p>
      ) : null}

      <section>
        <h3 className="d3 m-0 mb-2">Checks</h3>
        <ul className="m-0 list-none p-0">
          {report.map((item) => (
            <li
              key={item.key}
              className={
                item.ok
                  ? "flex items-start gap-3 border-b border-line py-3"
                  : "flex items-start gap-3 border-b border-line bg-warn/10 px-2 py-3"
              }
            >
              <span aria-hidden className={item.ok ? "mt-1.5 size-2 shrink-0 bg-ink" : "mt-1.5 size-2 shrink-0 bg-warn"} />
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[14px] leading-snug">{item.label}</p>
                <p className="small m-0 mt-0.5">{item.detail}</p>
              </div>
              <Tag tone={item.ok ? "ok" : "warn"}>{item.ok ? "Done" : "Blocked"}</Tag>
            </li>
          ))}
        </ul>
      </section>

      {detail.status !== "PROCESSING" && (modelUrls.poster || modelUrls.stills.length > 0) ? (
        <section>
          <h3 className="d3 m-0 mb-2">Preview</h3>
          <p className="small m-0 mb-3">Read-only renders produced by the pipeline at 1280 × 720.</p>
          {modelUrls.poster ? (
            <figure className="m-0">
              <img
                src={modelUrls.poster}
                alt={`Poster render of ${detail.fileName}`}
                className="block w-full max-w-[720px] rounded-field border border-line"
              />
              <figcaption className="small mt-1.5">Poster</figcaption>
            </figure>
          ) : null}
          {modelUrls.stills.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {modelUrls.stills.map((still) => (
                <figure key={still.key} className="m-0">
                  <img
                    src={still.url}
                    alt={`${still.label} still of ${detail.fileName}`}
                    className="block w-full rounded-field border border-line"
                  />
                  <figcaption className="small mt-1.5">{still.label}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {detail.status !== "PROCESSING" ? (
        <section>
          <h3 className="d3 m-0 mb-3">Stage settings</h3>
          <ModelSettingsForm
            key={`${detail.fallbackRule}-${viewPreset(detail.defaultView)}`}
            refCode={record.ref}
            defaultPreset={viewPreset(detail.defaultView)}
            fallbackRule={detail.fallbackRule}
          />
        </section>
      ) : null}

      {detail.levels.length > 0 ? (
        <section>
          <h3 className="d3 m-0 mb-3">Level mapping</h3>
          <ModelLabelsForm refCode={record.ref} levels={detail.levels} />
        </section>
      ) : null}

      <section>
        <h3 className="d3 m-0 mb-3">Revision history</h3>
        <ul className="m-0 list-none divide-y divide-line border-y border-line p-0">
          <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
            <span className="text-[13.5px]">
              <span className="data">r{detail.revision}</span> · {detail.fileName}{" "}
              <Tag tone={statusTone}>{statusLabel}</Tag>
            </span>
            <span className="small">
              current · {detail.processedAt ? formatDay(detail.processedAt) : "not processed"}
              {detail.triangles != null ? ` · ${detail.triangles.toLocaleString("en-US")} tris` : ""}
              {detail.levelsCount != null ? ` · ${detail.levelsCount} levels` : ""}
            </span>
          </li>
          {detail.revisions.map((revision) => (
            <li key={revision.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
              <span className="text-[13.5px] text-ink-2">
                <span className="data">r{revision.revision}</span> · {revision.fileName}{" "}
                <Tag tone={revision.status === "READY" ? "ok" : revision.status === "FAILED" ? "danger" : "warn"}>
                  {revision.status === "READY" ? "Ready" : revision.status === "FAILED" ? "Failed" : "Processing"}
                </Tag>
              </span>
              <span className="small">
                replaced {formatDay(revision.archivedAt)}
                {revision.triangles != null ? ` · ${revision.triangles.toLocaleString("en-US")} tris` : ""}
                {revision.levelsCount != null ? ` · ${revision.levelsCount} levels` : ""}
                {revision.failureReason ? ` · ${revision.failureReason}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {detail.status !== "PROCESSING" ? (
        <section>
          <h3 className="d3 m-0 mb-3">Replace the model</h3>
          <ModelUploadForm refCode={record.ref} replace />
        </section>
      ) : null}

      <section className="border-t border-line pt-4">
        <h3 className="d3 m-0 mb-2">Remove the model</h3>
        <p className="small m-0 mb-3 max-w-[64ch]">
          Deletes the model, its levels, revisions and every stored file (GLB, poster, stills). The
          listing stays published without a 3D stage.
        </p>
        <form action={removeModelAction}>
          <input type="hidden" name="ref" value={record.ref} />
          <button
            type="submit"
            className="h-9 rounded-field border border-danger/50 bg-raise px-3 text-[13px] text-danger hover:border-danger"
          >
            Remove model
          </button>
        </form>
      </section>
    </div>
  );
};
