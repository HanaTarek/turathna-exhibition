import { HrafScreen } from "@/components/hraf/HrafScreen";
import { getAnnouncements } from "@/lib/announcements";
import { getCraftSummaries } from "@/lib/crafts";

/** A cached copy of this page is rebuilt at most once a minute, when someone opens it (the announcement data is the
 *  shortest cache: 60 s). The Sanity webhook refreshes it at once on publish. It used to be 1 h / 5 min, which is why a
 *  new banner or an unticked "Show it" took minutes to appear. */
export const revalidate = 3600;

/** /hraf — “حرف تراثنا”: one card per craft, however many there are. */
export default async function HrafPage() {
  // fetched together; getAnnouncements never throws (a banner problem must not take the hub down): [] = no banner
  const [crafts, announcements] = await Promise.all([getCraftSummaries(), getAnnouncements()]);
  return <HrafScreen crafts={crafts} announcements={announcements} />;
}
