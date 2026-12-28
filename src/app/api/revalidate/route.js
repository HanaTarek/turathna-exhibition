import { revalidatePath, revalidateTag } from "next/cache";
import { tagsFor } from "@/lib/revalidateTags";

/** Sanity calls this on publish / unpublish / delete. Protected by a shared secret. */
export async function POST(request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get("x-revalidate-secret") !== secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const tags = tagsFor(await request.json().catch(() => null));
  // { expire: 0 } = the next visit already gets the fresh data
  if (tags) for (const tag of tags) revalidateTag(tag, { expire: 0 });
  else revalidatePath("/", "layout"); // unknown payload: refresh everything, to be safe
  return Response.json({ ok: true, refreshed: tags ?? "all" });
}
