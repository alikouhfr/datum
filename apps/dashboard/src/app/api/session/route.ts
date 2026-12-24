import { auth } from "@/auth";

// Protected API sample (401 without a session — the proxy already answers, this is the
// route-level check). Used by the auth matrix in e2e.
export const GET = async (): Promise<Response> => {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "unauthenticated" }, { status: 401 });
  return Response.json({ user: session.user });
};
