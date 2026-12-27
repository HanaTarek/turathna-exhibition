import { KioskApp } from "@/components/KioskApp";
import { getAbout } from "@/lib/about";
import { SITE_URL } from "@/lib/seo";

/** Facts for search engines: who runs the site, and the exhibition's dates and place (both from Sanity's About section). */
function structuredData(about) {
  const org = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "تراثنا",
    alternateName: "Turathna",
    url: SITE_URL,
    logo: `${SITE_URL}/images/logo.webp`,
  };
  const graph = [org];
  const venue =
    typeof about?.venue === "string"
      ? about.venue
      : (about?.venue?.ar ?? about?.venue?.en);
  if (about?.startDate && venue) {
    graph.push({
      "@type": "ExhibitionEvent",
      name: "معرض تراثنا | Turathna Exhibition",
      startDate: about.startDate,
      endDate: about.endDate ?? about.startDate,
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: venue,
        address: {
          "@type": "PostalAddress",
          streetAddress: venue,
          addressCountry: "EG",
        },
      },
      organizer: { "@id": org["@id"] },
      url: SITE_URL,
    });
  }
  // "<" is escaped so that text typed in Sanity can never close the script tag
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replace(/</g, "\\u003c");
}

/** The hall rebuilds at most once a minute (the About text is the shortest cache); a Sanity publish refreshes it at once. */
export const revalidate = 3600;

/** Starting page: splash → heritage hall → (arrow) → About the exhibition. All interactivity lives in <KioskApp/> (client). */
export default async function HomePage() {
  const about = await getAbout(); // never throws; null = no About section
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData(about) }}
      />
      <KioskApp about={about} />
    </>
  );
}
