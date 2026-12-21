import { revalidatePath, revalidateTag } from "next/cache";

/** Sanity calls this when a craft, an announcement OR the About section is published/edited/deleted. Protected by a shared secret. */
export async function POST(request) {
  if (
    request.headers.get("x-revalidate-secret") !== process.env.REVALIDATE_SECRET
  ) {
    return Response.json({ ok: false }, { status: 401 });
  }
  // Next 16: revalidateTag takes a second argument. { expire: 0 } = the next visit already gets the fresh data.
  revalidateTag("crafts", { expire: 0 });
  revalidateTag("announcements", { expire: 0 });
  revalidateTag("about", { expire: 0 });
  revalidatePath("/hraf"); // the hub page itself, so the finished HTML is rebuilt too
  revalidatePath("/"); // the hall, which now carries the About section
  return Response.json({ ok: true });
}
