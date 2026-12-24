import type { ReactElement } from "react";
import { Tag } from "@datum/ui";
import { formatDay } from "@/shared/lib/listing";
import { PublishForm } from "./PublishForm";
import type { PublishStepProps } from "./editorForms.types";

// The publish checklist: every rule from evaluatePublishReadiness with the reason when it
// fails; the Publish button stays disabled until all checks pass.
export const PublishStep = ({ record, checks, liveUrl }: PublishStepProps): ReactElement => {
  const ready = checks.every((check) => check.ok);
  const firstBlocked = checks.find((check) => !check.ok);
  const fixHref = firstBlocked ? `/listings/${record.ref}?step=${firstBlocked.key}` : null;

  if (record.status === "PUBLISHED") {
    return (
      <div className="border border-ok/40 bg-ok/10 px-4 py-4">
        <p role="status" className="m-0 text-[14px] [font-weight:560] text-ok">
          Published{record.publishedAt ? ` on ${formatDay(record.publishedAt)}` : ""} · version {record.version}
        </p>
        <p className="small m-0 mt-1.5">
          The listing is live for buyers in {record.currency === "IRT" ? "Iran" : "its market"}.
          {liveUrl ? (
            <>
              {" "}
              <a href={liveUrl} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-[3px]">
                Open the public page
              </a>
            </>
          ) : null}
        </p>
      </div>
    );
  }

  return (
    <div>
      <ul className="m-0 list-none border-t border-ink p-0">
        {checks.map((check) => (
          <li
            key={check.key}
            className={check.ok ? "flex items-start gap-3 border-b border-line py-3" : "flex items-start gap-3 border-b border-line bg-warn/10 px-2 py-3"}
          >
            <span
              aria-hidden
              className={check.ok ? "mt-1.5 size-2 shrink-0 bg-ink" : "mt-1.5 size-2 shrink-0 bg-warn"}
            />
            <div className="min-w-0 flex-1">
              <p className={check.ok ? "m-0 text-[14px] leading-snug" : "m-0 text-[14px] leading-snug [font-weight:560] text-ink"}>
                {check.label}
              </p>
              <p className="small m-0 mt-0.5">{check.detail}</p>
            </div>
            <Tag tone={check.ok ? "ok" : "warn"}>{check.ok ? "Done" : "Blocked"}</Tag>
          </li>
        ))}
      </ul>
      <PublishForm refCode={record.ref} ready={ready} fixHref={fixHref} />
    </div>
  );
};
