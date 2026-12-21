import { notFound } from "next/navigation";
import { ExhibitorScreen } from "@/components/exhibition/ExhibitorScreen";
import { getExhibitors } from "@/lib/crafts";

export const revalidate = 300;

export default async function Page({ params }) {
  const { startupId } = await params;
  const startup = (await getExhibitors()).find((s) => s.id === startupId);
  if (!startup) notFound();
  return <ExhibitorScreen key={startup.id} startup={startup} />;
}
