// PLACE AT: src/app/hraf/[slug]/page.jsx  (NEW FILE – replaces src/app/hraf/rugs/page.jsx)
import { notFound } from "next/navigation";
import { CraftScreen } from "@/components/craft/CraftScreen";
import { getCraft, getCraftSlugs } from "@/lib/crafts";
import { describe } from "@/lib/seo";

/** Re-check the data source every 5 minutes (only matters once the content comes from a CMS). */
export const revalidate = 3600;

/** Every published craft is built ahead of time; a slug added later is rendered on first visit. */
export async function generateStaticParams() {
  return (await getCraftSlugs()).map((slug) => ({ slug }));
}

// `await params` works on every Next.js version (it is a plain object before 15, a promise from 15 on)
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const craft = await getCraft(slug);
  if (!craft) return {};
  return {
    title: `${craft.title.ar} | ${craft.title.en}`,
    description: describe(craft.guide.about?.lead.ar, craft.teaser.ar, `${craft.title.ar} في معرض تراثنا للحرف التراثية المصرية.`),
  };
}

/** /hraf/[slug] — one page for every craft (/hraf/rugs, /hraf/wood, …). Opened from a card on /hraf. */
export default async function CraftPage({ params }) {
  const { slug } = await params;
  const craft = await getCraft(slug);
  if (!craft) notFound();
  // key = slug: going from one craft straight to another must not carry over the open tab or the product filter
  return <CraftScreen key={craft.slug} craft={craft} />;
}
