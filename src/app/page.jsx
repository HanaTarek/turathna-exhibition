import { KioskApp } from "@/components/KioskApp";
import { getAbout } from "@/lib/about";

/** The hall rebuilds at most once a minute (the About text is the shortest cache); a Sanity publish refreshes it at once. */
export const revalidate = 3600;

/** Starting page: splash → heritage hall → (arrow) → About the exhibition. All interactivity lives in <KioskApp/> (client). */
export default async function HomePage() {
  const about = await getAbout(); // never throws; null = no About section
  return <KioskApp about={about} />;
}
