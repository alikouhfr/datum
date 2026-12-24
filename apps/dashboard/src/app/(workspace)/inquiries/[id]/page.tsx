import type { ReactElement } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb, Tag } from "@datum/ui";
import { formatDay } from "@/shared/lib/listing";
import { inquiryLabel, inquiryTone } from "@/shared/lib/inquiry";
import { pickSearchParam } from "@/shared/lib/searchParams";
import { getCore } from "@/shared/lib/core";
import { requireWorkspace } from "../../_lib/workspaceData";
import { replyInquiryAction, setInquiryStatusAction } from "../_lib/inquiryActions";

export const instant = false;

const Page = async ({ params, searchParams }: PageProps<"/inquiries/[id]">): Promise<ReactElement> => {
  const { id } = await params;
  const query = await searchParams;
  const { workspace } = await requireWorkspace();
  const item = await getCore().inquiry.inboxItem(workspace.agencyId, id);
  if (!item) notFound();

  const repliedNow = pickSearchParam(query, "replied") === "1";
  const replyError = pickSearchParam(query, "error") === "reply";
  const statusActions = (["OPENED", "CLOSED", "SPAM"] as const).filter((status) => status !== item.status);

  return (
    <>
      <Breadcrumb
        items={[
          { label: workspace.agencyName },
          { label: "Inquiries", href: "/inquiries" },
          { label: item.name },
        ]}
      />

      <div className="mt-4 border-b border-ink pb-5">
        <p className="label m-0 flex flex-wrap items-center gap-2">
          Inquiry · received <span className="data">{formatDay(item.createdAt)}</span>
        </p>
        <h1 className="d2 mt-1.5">{item.name}</h1>
        <p className="m-0 mt-2 flex flex-wrap items-center gap-3">
          <Tag tone={inquiryTone(item.status)}>{inquiryLabel(item.status)}</Tag>
          <span className="small">
            {item.propertyRef} · {item.streetAddress} · {item.districtName}
          </span>
          <Link href={`/listings/${item.propertyRef}?step=basics`} className="text-[13px] text-ink underline underline-offset-[3px]">
            Open listing
          </Link>
        </p>
      </div>

      {repliedNow ? (
        <p role="status" className="m-0 mt-4 border border-ok/40 bg-ok/10 px-3 py-2 text-[13px] text-ok">
          Reply note saved. The inquiry is marked Replied.
        </p>
      ) : null}
      {replyError ? (
        <p role="alert" className="m-0 mt-4 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          Write a short reply note (2 characters or more) before saving.
        </p>
      ) : null}

      <div className="mt-6 grid gap-8 min-[1025px]:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <section>
            <h2 className="label m-0 mb-2">Message</h2>
            <p className="m-0 whitespace-pre-line border border-line bg-sheet px-4 py-3 text-[14px] leading-relaxed">
              {item.message}
            </p>
          </section>

          <section className="mt-7">
            <h2 className="d3 m-0 mb-3">Reply note</h2>
            {item.replyNote ? (
              <div className="mb-4 border-s-[3px] border-ok bg-sheet px-4 py-3">
                <p className="m-0 whitespace-pre-line text-[14px] leading-relaxed">{item.replyNote}</p>
                {item.repliedAt ? (
                  <p className="small m-0 mt-2">
                    Saved <span className="data">{formatDay(item.repliedAt)}</span>
                  </p>
                ) : null}
              </div>
            ) : null}
            <form action={replyInquiryAction} className="flex flex-col gap-3">
              <input type="hidden" name="id" value={item.id} />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="replyNote" className="text-[12px] [font-weight:500] text-ink-3">
                  Reply note
                </label>
                <textarea
                  id="replyNote"
                  name="replyNote"
                  rows={4}
                  required
                  minLength={2}
                  maxLength={2000}
                  defaultValue={item.replyNote ?? ""}
                  placeholder="What you told the buyer on the phone or by message"
                  className="block w-full rounded-field border border-line-strong bg-raise px-3 py-2 text-[14px] text-ink"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="h-9 rounded-field bg-accent px-3.5 text-[13px] [font-weight:520] text-paper hover:bg-accent-hi"
                >
                  Send reply note
                </button>
                <p className="small m-0">Saves the note and marks the inquiry Replied — no email is sent from here.</p>
              </div>
            </form>
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section>
            <h2 className="label m-0 mb-2">Contact</h2>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13.5px]">
              <dt className="text-ink-3">Phone</dt>
              <dd className="m-0">
                <a href={`tel:${item.phone}`} className="text-ink underline underline-offset-[3px]">
                  {item.phone}
                </a>
              </dd>
              <dt className="text-ink-3">Email</dt>
              <dd className="m-0 break-words">{item.email ?? "—"}</dd>
              <dt className="text-ink-3">Source</dt>
              <dd className="m-0">{item.source ?? "property page"}</dd>
              <dt className="text-ink-3">Received</dt>
              <dd className="m-0 data">{formatDay(item.createdAt)}</dd>
            </dl>
          </section>

          <section>
            <h2 className="label m-0 mb-2">Status</h2>
            <div className="flex flex-wrap items-center gap-3">
              {statusActions.map((status) => (
                <form key={status} action={setInquiryStatusAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="status" value={status} />
                  <button type="submit" className="text-[13px] text-ink underline underline-offset-[3px] hover:text-ink-2">
                    {status === "OPENED" ? "Mark opened" : status === "CLOSED" ? "Mark closed" : "Mark spam"}
                  </button>
                </form>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
};

export default Page;
