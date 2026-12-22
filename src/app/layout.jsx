import { ViewTransition } from "react";
import { Tajawal } from "next/font/google";
import { LanguageProvider } from "@/context/LanguageContext";
import "@/styles/base.css";
import "@/styles/keyframes.css";
import "@/styles/splash.css";
import "@/styles/logo.css";
import "@/styles/home-scene.css";
import "@/styles/ui.css";
import "@/styles/about.css";
import "@/styles/sitenav.css";
const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["500", "700", "800"],
  display: "swap",
  variable: "--font-tajawal",
});
export const metadata = {
  title: "تراثنا | Turathna",
  description: "تراثنا — رحلة في التاريخ المصري",
  formatDetection: { telephone: false },
  other: { "mobile-web-app-capable": "yes" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fce7cd",
};
export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={tajawal.variable}>
      <body>
        {/* one language state for every route, so the choice survives hall → /hraf → back */}
        <LanguageProvider>
          <ViewTransition>{children}</ViewTransition>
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
