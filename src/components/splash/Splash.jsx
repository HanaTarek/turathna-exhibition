"use client";
import { useRef } from "react";
import { SITE } from "@/config/site";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout, useReadyLayout } from "@/context/LayoutContext";
import { useElementHeight } from "@/hooks/useElementHeight";
import { useSplashFocus } from "@/hooks/useSplashFocus";
import { cssVars } from "@/lib/cssVars";
import { ExhibitionHeading } from "@/components/ui/ExhibitionHeading";
import { SplashFrame } from "./SplashFrame";
/** "Touch to begin" attract screen. Any touch / key (handled in <KioskProvider/>) starts the experience. */
export function Splash({ about = null }) {
  const { t } = useLanguage();
  const { splash, vw, vh } = useReadyLayout();
  const { setHintHeight } = useLayout();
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
      aria-label={`${t.expoName} — ${t.splashHint}`}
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
          <ExhibitionHeading about={about} />
          <div className="hand" />
          <b>{t.splashHint}</b>
          <span lang="en" dir="ltr">
            {t.splashHintSub}
          </span>
        </div>
      )}
    </section>
  );
}
