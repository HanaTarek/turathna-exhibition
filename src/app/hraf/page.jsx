import { HrafScreen } from "@/components/hraf/HrafScreen";
import { getCraftSummaries } from "@/lib/crafts";

/** Re-check the data source every hour (the Sanity webhook refreshes it on demand; only matters once the content comes from Sanity). */
export const revalidate = 3600;

/** /hraf — “حرف تراثنا”: one card per craft, however many there are. */
export default async function HrafPage() {
  const crafts = await getCraftSummaries(); // static files today, Sanity later – this line never changes
  return <HrafScreen crafts={crafts} />;
}
