import type { NextRequest } from "next/server";
import { getStorage } from "@/shared/lib/storage";

// Signed delivery for listing media (photos and floor plans) stored by the workspace
// service in .storage/media/... — the only way an image reaches the browser.
export const GET = async (
  request: NextRequest,
  context: { params: Promise<{ key: string[] }> },
): Promise<Response> => {
  const { key } = await context.params;
  const storageKey = key.join("/");
  const url = new URL(request.url);
  const storage = getStorage();

  if (!storage.verifyRead(storageKey, url.searchParams.get("exp"), url.searchParams.get("sig"))) {
    return new Response("This link is invalid or has expired.", { status: 403 });
  }

  const file = await storage.get(storageKey);
  if (!file) return new Response("Not found.", { status: 404 });

  const body = new ArrayBuffer(file.data.byteLength);
  new Uint8Array(body).set(file.data);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(body.byteLength),
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
