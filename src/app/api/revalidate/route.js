import { revalidateTag } from "next/cache";

/** Sanity calls this when a craft is published/edited/deleted. Protected by a shared secret. */
export async function POST(request) {
  if (
    request.headers.get("x-revalidate-secret") !== process.env.REVALIDATE_SECRET
  ) {
    return Response.json({ ok: false }, { status: 401 });
  }
  // Next 16: revalidateTag takes a second argument. { expire: 0 } = the next visit already gets the fresh data.
  revalidateTag("crafts", { expire: 0 });
  return Response.json({ ok: true });
}
