import { ViewTransition } from "react";
import { Tajawal } from "next/font/google";
import { RoundProvider } from "@/context/RoundContext";
import { SITE } from "@/config/site";
import { SITE_URL } from "@/lib/seo";
import { getRound } from "@/lib/crafts";
import { roundYearOf } from "@/lib/roundStatus";
import { LanguageProvider } from "@/context/LanguageContext";
import "@/styles/base.css";
import "@/styles/buttons.css";
import "@/styles/scroll-hint.css";
import "@/styles/motion.css";
import "@/styles/keyframes.css";
import "@/styles/splash.css";
import "@/styles/logo.css";
import "@/styles/home-scene.css";
import "@/styles/ui.css";
import "@/styles/about.css";
import "@/styles/sitenav.css";
const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800"],
  display: "swap",
  variable: "--font-tajawal",
});
export const metadata = {
  // the picture shown when a link is shared (WhatsApp, Facebook)
  openGraph: {
    type: "website",
    title: "معرض تراثنا للحرف المصرية | turathna exhibition",
    images: [{ url: "/images/share.jpg", width: 1200, height: 630 }],
  },
  // canonical: every page names its own address on the main domain
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "./" },
  title: "تراثنا | Turathna",
  description:
    "معرض تراثنا للحرف المصرية: معرض يحتفي بالحرف المصرية اليدوية، ويجمع صنّاعها وأصحاب المشاريع في مكان واحد.",
  formatDetection: { telephone: false },
  other: { "mobile-web-app-capable": "yes" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fce7cd",
};
export default async function RootLayout({ children }) {
  // only the round data, NOT the whole About text: otherwise every page would depend on the "about" tag
  const r = await getRound().catch(() => ({ year: SITE.edition }));
  const round = {
    roundYear: roundYearOf(r.roundYear, r.startDate),
    startDate: r.startDate,
    endDate: r.endDate,
    year: r.year,
  };
  return (
    <html lang="ar" dir="rtl" className={tajawal.variable}>
      <body>
        {/* one language state for every route, so the choice survives hall → /hraf → back */}
        <LanguageProvider>
          <RoundProvider value={round}>
            <ViewTransition>{children}</ViewTransition>
          </RoundProvider>
        </LanguageProvider>
        <noscript>
          <style>{".loader { display: none; }"}</style>
          <p
            style={{
              position: "fixed",
              inset: 0,
              display: "grid",
              placeItems: "center",
              margin: 0,
              color: "#0f4163",
              font: "800 24px Tajawal, sans-serif",
            }}
          >
            تراثنا — يتطلب تفعيل JavaScript
          </p>
        </noscript>
      </body>
    </html>
  );
}
