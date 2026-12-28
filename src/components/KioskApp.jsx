"use client";
import { InfoCardProvider } from "@/context/InfoCardContext";
import { KioskProvider, useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { cssVars } from "@/lib/cssVars";
import { cx } from "@/lib/cx";
import { HomeText } from "./HomeText";
import { AboutLayer } from "./about/AboutLayer";
import { Logo } from "./layout/Logo";
import { HomeScene } from "./scene/HomeScene";
import { HallLoader } from "./splash/HallLoader";
import { Loader } from "./splash/Loader";
import { Splash } from "./splash/Splash";
import { Dock } from "./ui/Dock";
import { InfoCard } from "./ui/InfoCard";
import { LangToggle } from "./ui/LangToggle";
/** Provider stack + the page shell. */
/** `about`: the “About the exhibition” content from getAbout() (null = no arrow, no sections). */
export function KioskApp({ about = null }) {
  return (
    <LayoutProvider>
      <InfoCardProvider>
        <KioskProvider>
          <KioskShell about={about} />
        </KioskProvider>
      </InfoCardProvider>
    </LayoutProvider>
  );
}
/**
 * Root element: carries the state classes the CSS keys off
 * (`is-home`, `ready`, `nocur`) and the two layout custom properties.
 */
function KioskShell({ about }) {
  const { layout } = useLayout();
  const { t } = useLanguage();
  const { phase, entering, assetsReady, progress, hallProgress, cursorHidden } = useKiosk();
  return (
    <div
      className={cx("kiosk", phase === "home" && "is-home", layout && assetsReady && "ready", cursorHidden && "nocur", entering && "entering")}
      style={
        layout
          ? cssVars({
              "--Hu": `${layout.Hu}px`,
              "--dockb": layout.dockBottom != null ? `${layout.dockBottom}px` : undefined,
            })
          : undefined
      }
    >
      {/* the page's one heading: in the HTML from the start, whichever screen (loader, splash, hall, About) is up */}
      <h1 className="sr-only">{t.exhibitionName}</h1>
      <HomeText about={about} />
      {/* first loading screen: waits only for the logo + the frame, so "touch to begin" appears quickly */}
      <Loader progress={progress} done={Boolean(layout) && assetsReady} />
      {/* after the touch: stays until the whole hall (backdrop, carpet, cabinet, pillows) is ready */}
      {layout && assetsReady && <HallLoader progress={hallProgress} done={!entering} />}
      {/* nothing is drawn before the first client measurement (kiosk screens, no SEO content to lose) */}
      {layout && (
        <>
          <Splash />
          {/* the hall is only mounted once the splash is ready: its images download behind "touch to begin",
              not at the same time as the logo and the frame */}
          {assetsReady && <HomeScene />}
          <LangToggle className="ui" />
          <Dock hasCue={!!about} about={about} />
          <Logo />
          <InfoCard />
          {/* under the hall: appears once the hall has settled (see AboutLayer) */}
          <AboutLayer content={about} />
        </>
      )}
    </div>
  );
}
