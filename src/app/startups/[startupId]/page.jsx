import { notFound } from "next/navigation";
import { ExhibitorScreen } from "@/components/exhibition/ExhibitorScreen";
import { getExhibitor, getExhibitors } from "@/lib/crafts";
import { describe } from "@/lib/seo";

export const revalidate = false; // static: rebuilt on each deploy

export async function generateStaticParams() {
  return (await getExhibitors()).map((s) => ({ startupId: s.id }));
}

export async function generateMetadata({ params }) {
  const { startupId } = await params;
  const startup = await getExhibitor(startupId);
  if (!startup) return {};
  const { ar, en } = startup.name;
  return {
    title: ar === en ? ar : `${ar} | ${en}`,
    description: describe(startup.about.ar, `${ar}: مشارك في معرض تراثنا ضمن ${startup.craftLabel.ar}.`),
  };
}

export default async function Page({ params }) {
  const { startupId } = await params;
  const startup = await getExhibitor(startupId);
  if (!startup) notFound();
  return <ExhibitorScreen key={startup.id} startup={startup} />;
}
