import { HrafScreen } from "@/components/hraf/HrafScreen";
import { getAnnouncements } from "@/lib/announcements";
import { getCraftSummaries } from "@/lib/crafts";

export const revalidate = false; // static: rebuilt on each deploy

/** /hraf — “حرف تراثنا”: one card per craft, however many there are. */
export default async function HrafPage() {
  // fetched together; getAnnouncements never throws (a banner problem must not take the hub down): [] = no banner
  const [crafts, announcements] = await Promise.all([getCraftSummaries(), getAnnouncements()]);
  return <HrafScreen crafts={crafts} announcements={announcements} />;
}
