"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { inquiryReplySchema, inquiryStatusSchema } from "@datum/contracts";
import { getCore } from "@/shared/lib/core";
import { requireWorkspace } from "../../_lib/workspaceData";

export const replyInquiryAction = async (formData: FormData): Promise<void> => {
  const { workspace } = await requireWorkspace();
  const id = String(formData.get("id") ?? "");
  if (!id) notFound();
  const parsed = inquiryReplySchema.safeParse({ replyNote: formData.get("replyNote") ?? "" });
  if (!parsed.success) redirect(`/inquiries/${id}?error=reply`);
  const saved = await getCore().inquiry.reply(workspace.agencyId, id, parsed.data.replyNote);
  if (!saved) notFound();
  revalidatePath("/inquiries");
  revalidatePath(`/inquiries/${id}`);
  redirect(`/inquiries/${id}?replied=1`);
};

export const setInquiryStatusAction = async (formData: FormData): Promise<void> => {
  const { workspace } = await requireWorkspace();
  const id = String(formData.get("id") ?? "");
  const parsed = inquiryStatusSchema.safeParse(formData.get("status"));
  if (!id || !parsed.success) notFound();
  const saved = await getCore().inquiry.setStatus(workspace.agencyId, id, parsed.data);
  if (!saved) notFound();
  revalidatePath("/inquiries");
  revalidatePath(`/inquiries/${id}`);
  redirect(`/inquiries/${id}`);
};
