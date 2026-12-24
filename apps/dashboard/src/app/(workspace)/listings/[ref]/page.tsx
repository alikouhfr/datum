import type { ReactElement } from "react";
import { notFound } from "next/navigation";
import { evaluatePublishReadiness } from "@datum/core";
import { Breadcrumb, StepsNav, Tag } from "@datum/ui";
import { DEAL_LABELS, formatDay, statusLabel, statusTone } from "@/shared/lib/listing";
import { pickSearchParam } from "@/shared/lib/searchParams";
import { requireWorkspace } from "../../_lib/workspaceData";
import { loadEditorView } from "../_lib/editorData";
import { EDITOR_STEPS, editorStepItems, isStepKey } from "../_lib/editorModel";
import type { EditorStepKey } from "../_lib/editorModel";
import { BasicsStepForm } from "./_components/BasicsStepForm";
import { LocationStepForm } from "./_components/LocationStepForm";
import { MediaStepForm } from "./_components/MediaStepForm";
import { ModelStep } from "./_components/ModelStep";
import { PricingStepForm } from "./_components/PricingStepForm";
import { PublishStep } from "./_components/PublishStep";
import { SpecsStepForm } from "./_components/SpecsStepForm";

export const instant = false;

const Page = async ({ params, searchParams }: PageProps<"/listings/[ref]">): Promise<ReactElement> => {
  const { ref } = await params;
  const query = await searchParams;
  const { workspace } = await requireWorkspace();
  const view = await loadEditorView(workspace, ref);
  if (!view) notFound();

  const record = view.record;
  const stepParam = pickSearchParam(query, "step");
  const active: EditorStepKey = isStepKey(stepParam) ? stepParam : "basics";
  const saved = pickSearchParam(query, "saved");
  const removed = pickSearchParam(query, "removed") === "1";
  const publishedNow = pickSearchParam(query, "published") === "1";
  const photoCount = record.media.filter((media) => media.kind === "PHOTO").length;
  const checks = evaluatePublishReadiness({ ...record, photoCount });
  const stepLabel = EDITOR_STEPS.find((step) => step.key === active)?.label ?? "Basics";

  return (
    <>
      <Breadcrumb
        items={[
          { label: workspace.agencyName },
          { label: "Inventory", href: "/inventory" },
          { label: record.ref },
        ]}
      />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 pb-5">
        <div className="min-w-0">
          <p className="label m-0 flex flex-wrap items-center gap-2">
            <span className="data">{record.ref}</span>
            <Tag tone={statusTone(record.status)}>{statusLabel(record.status)}</Tag>
          </p>
          <h1 className="d2 mt-1.5 max-w-[26ch] [text-wrap:balance]">{record.streetAddress}</h1>
          <p className="small mt-2">
            {DEAL_LABELS[record.dealType]} · {record.districtName}
            {record.neighborhood ? ` · ${record.neighborhood}` : ""} · {record.areaM2} m² · {workspace.currencyLabel}
          </p>
        </div>
        {view.liveUrl ? (
          <a
            href={view.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[13px] text-ink underline underline-offset-4"
          >
            View listing
          </a>
        ) : null}
      </div>

      {saved ? (
        <p role="status" className="m-0 mb-4 border border-ok/40 bg-ok/10 px-3 py-2 text-[13px] text-ok">
          {saved === "media" ? "Media updated." : saved === "model" ? "Model updated." : "Step saved."}
        </p>
      ) : null}
      {removed ? (
        <p role="status" className="m-0 mb-4 border border-ok/40 bg-ok/10 px-3 py-2 text-[13px] text-ok">
          Model removed from this listing.
        </p>
      ) : null}
      {publishedNow && record.status === "PUBLISHED" ? (
        <p role="status" className="m-0 mb-4 border border-ok/40 bg-ok/10 px-3 py-2 text-[13px] text-ok">
          The listing is live{record.publishedAt ? ` since ${formatDay(record.publishedAt)}` : ""}.
        </p>
      ) : null}

      <div className="grid gap-8 border-t border-ink pt-5 min-[1025px]:grid-cols-[190px_minmax(0,1fr)]">
        <StepsNav items={editorStepItems(record, active)} label="Listing editor steps" />

        <section aria-label="Editor step" className="min-w-0">
          <h2 className="d3 m-0 mb-4">{stepLabel}</h2>
          {active === "basics" ? <BasicsStepForm record={record} /> : null}
          {active === "location" ? <LocationStepForm record={record} districts={view.districts} /> : null}
          {active === "specs" ? <SpecsStepForm record={record} /> : null}
          {active === "pricing" ? (
            <PricingStepForm
              record={record}
              minorUnits={workspace.currencyMinorUnits}
              currencyLabel={workspace.currencyLabel}
            />
          ) : null}
          {active === "media" ? <MediaStepForm record={record} signedMedia={view.signedMedia} /> : null}
          {active === "model" ? <ModelStep record={record} modelUrls={view.modelUrls} /> : null}
          {active === "publish" ? <PublishStep record={record} checks={checks} liveUrl={view.liveUrl} /> : null}
        </section>
      </div>
    </>
  );
};

export default Page;
