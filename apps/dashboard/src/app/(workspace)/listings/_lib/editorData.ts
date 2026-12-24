import type { DistrictOption, ListingEditorRecord, WorkspaceIdentity } from "@datum/core";
import { getCore } from "@/shared/lib/core";
import { getStorage } from "@/shared/lib/storage";

export type EditorView = {
  record: ListingEditorRecord;
  districts: DistrictOption[];
  signedMedia: Record<string, string>;
  liveUrl: string | null;
};

export const loadEditorView = async (workspace: WorkspaceIdentity, ref: string): Promise<EditorView | null> => {
  const core = getCore();
  const record = await core.workspace.editor(workspace.agencyId, ref);
  if (!record) return null;
  const districts = await core.workspace.districts(workspace.countryId);
  const storage = getStorage();
  const signedMedia: Record<string, string> = {};
  for (const media of record.media) {
    signedMedia[media.id] = storage.signRead(media.storageKey, 1800).url;
  }
  const base = process.env["NEXT_PUBLIC_CLIENT_URL"] ?? "http://localhost:3100";
  const liveUrl = record.status === "PUBLISHED" ? `${base}/${workspace.countryCode}/property/${record.ref}` : null;
  return { record, districts, signedMedia, liveUrl };
};
