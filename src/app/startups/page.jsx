import { ExhibitorsScreen } from "@/components/exhibition/ExhibitorsScreen";
import { getExhibitors, getRound } from "@/lib/crafts";

export const revalidate = false; // static: rebuilt on each deploy

export default async function Page() {
  return <ExhibitorsScreen exhibitors={await getExhibitors()} round={(await getRound()).year} />;
}
