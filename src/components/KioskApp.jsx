"use client";
import { InfoCardProvider } from "@/context/InfoCardContext";
import { KioskProvider, useKiosk } from "@/context/KioskContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { cssVars } from "@/lib/cssVars";
import { cx } from "@/lib/cx";
import { GoldDust } from "./layout/GoldDust";
import { Logo } from "./layout/Logo";
import { HomeScene } from "./scene/HomeScene";
import { Loader } from "./splash/Loader";
import { Splash } from "./splash/Splash";
import { Dock } from "./ui/Dock";
import { InfoCard } from "./ui/InfoCard";
import { LangToggle } from "./ui/LangToggle";
/** Provider stack + the page shell. */
export function KioskApp() {
  return (
    <LayoutProvider>
      <InfoCardProvider>
        <KioskProvider>
          <KioskShell />
        </KioskProvider>
      </InfoCardProvider>
    </LayoutProvider>
  );
}
/**
 * Root element: carries the state classes the CSS keys off
 * (`is-home`, `ready`, `nocur`) and the two layout custom properties.
 */
function KioskShell() {
  const { layout } = useLayout();
  const { phase, entering, assetsReady, progress, cursorHidden } = useKiosk();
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
      <Loader progress={progress} done={Boolean(layout) && assetsReady} />
      {/* between splash and hall (mounted once the first loading screen is done) */}
      {layout && assetsReady && <Loader className="loader-enter" done={!entering} />}
      {/* nothing is drawn before the first client measurement (kiosk screens, no SEO content to lose) */}
      {layout && (
        <>
          <GoldDust />
          <Splash />
          <HomeScene />
          <LangToggle className="ui" />
          <Dock />
          <Logo />
          <InfoCard />
        </>
      )}
    </div>
  );
}
