import { ExhibitorsScreen } from "@/components/exhibition/ExhibitorsScreen";
import { getExhibitors, getRound } from "@/lib/crafts";

export const revalidate = 300;

export default async function Page() {
  return <ExhibitorsScreen exhibitors={await getExhibitors()} round={(await getRound()).year} />;
}
