import { notFound } from "next/navigation";
import { ExhibitorScreen } from "@/components/exhibition/ExhibitorScreen";
import { getExhibitors } from "@/lib/crafts";
import { describe } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { startupId } = await params;
  const startup = (await getExhibitors()).find((s) => s.id === startupId);
  if (!startup) return {};
  const { ar, en } = startup.name;
  return {
    title: ar === en ? ar : `${ar} | ${en}`,
    description: describe(startup.about.ar, `${ar}: مشارك في معرض تراثنا ضمن ${startup.craftLabel.ar}.`),
  };
}

export default async function Page({ params }) {
  const { startupId } = await params;
  const startup = (await getExhibitors()).find((s) => s.id === startupId);
  if (!startup) notFound();
  return <ExhibitorScreen key={startup.id} startup={startup} />;
}
