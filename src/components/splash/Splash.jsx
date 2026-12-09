"use client";
import { useRef } from "react";
import { SITE } from "@/config/site";
import { useLanguage } from "@/context/LanguageContext";
import { useKiosk } from "@/context/KioskContext";
import { useLayout, useReadyLayout } from "@/context/LayoutContext";
import { useElementHeight } from "@/hooks/useElementHeight";
import { useSplashFocus } from "@/hooks/useSplashFocus";
import { cssVars } from "@/lib/cssVars";
import { SplashFrame } from "./SplashFrame";
import { LoaderShape } from "./Loader";
/** "Touch to begin" attract screen. Any touch / key (handled in <KioskProvider/>) starts the experience. */
export function Splash() {
  const { t } = useLanguage();
  const { splash, vw, vh } = useReadyLayout();
  const { setHintHeight } = useLayout();
  const { waitingHall } = useKiosk();
  const root = useRef(null);
  const hint = useRef(null);
  useElementHeight(hint, setHintHeight);
  useSplashFocus(root);
  return (
    <section
      ref={root}
      className="splash"
      role="button"
      tabIndex={0}
      aria-label={t.splashAria}
      aria-busy={waitingHall}
      style={cssVars({
        "--ly": `${splash.logo.cy}px`,
      })}
    >
      {/* ornamental frame: corners + side strips + centre caps, sized from the screen */}
      <SplashFrame vw={vw} vh={vh} />

      <div className="sweep" aria-hidden="true" />
      <i className="rip" aria-hidden="true" />
      <i className="rip" aria-hidden="true" style={{ animationDelay: "2.7s" }} />

      {SITE.showSplashHint && (
        <div ref={hint} className="hint" aria-hidden="true" style={{ top: splash.hintTop }}>
          <div className="hand" />
          <b>{t.splashHint}</b>
          <span lang="en" dir="ltr">
            {t.splashHintSub}
          </span>
        </div>
      )}

      {/* a touch arrived before the hall's images did: the "touch to begin" prompt turns into this loading indicator
          instead of opening a half-empty hall. It sits in the hint's slot (absolute, so nothing around it moves),
          the hint fades out as it fades in, and the hall opens the moment its last image is ready. */}
      {waitingHall && (
        <div className="hint-wait" role="status" aria-live="polite" style={{ top: splash.hintTop }}>
          <LoaderShape className="loader-shape" />
          <b>{t.hallLoading}</b>
          <span lang="en" dir="ltr">
            {t.hallLoadingSub}
          </span>
          <div className="loader-bar loader-bar--wait" aria-hidden="true">
            <i />
          </div>
        </div>
      )}
    </section>
  );
}
