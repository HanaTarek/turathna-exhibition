"use client";
import { ASSETS, AR } from "@/config/scene";
import { useRef } from "react";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { useReadyLayout } from "@/context/LayoutContext";
import { cssVars } from "@/lib/cssVars";
/**
 * One logo for both screens: it glides from the splash position to the top
 * of the home screen (CSS transition on left/top/width).
 */
export function Logo() {
  const layout = useReadyLayout();
  const { phase, goSplash } = useKiosk();
  const { t } = useLanguage();
  // the tap that leaves the splash must never also press the hall's logo
  const pressed = useRef(false);
  const target = phase === "home" ? layout.homeLogo : layout.splash.logo;
  const width = target.h * AR;
  return (
    <div
      className="logo"
      aria-hidden={phase !== "home"}
      style={{
        left: layout.vw / 2 - width / 2,
        top: target.cy - target.h / 2,
        width,
        ...cssVars({ "--logo": `url(${ASSETS.logo})` }),
      }}
    >
      <img src={ASSETS.logo} alt="" draggable={false} />
      <div className="shine" />
      {/* clickable only in the hall; on the splash a touch anywhere still starts the visit */}
      {phase === "home" && (
        <button
          type="button"
          className="logo__home"
          aria-label={t.backToStart}
          onPointerDown={() => (pressed.current = true)}
          onClick={(e) => {
            // detail is 0 for a keyboard press, which has no pointer
            if (pressed.current || e.detail === 0) goSplash();
            pressed.current = false;
          }}
        />
      )}
    </div>
  );
}
