"use client";
import { ASSETS, AR } from "@/config/scene";
import { useKiosk } from "@/context/KioskContext";
import { useReadyLayout } from "@/context/LayoutContext";
import { cssVars } from "@/lib/cssVars";
/**
 * One logo for both screens: it glides from the splash position to the top
 * of the home screen (CSS transition on left/top/width).
 */
export function Logo() {
  const layout = useReadyLayout();
  const { phase } = useKiosk();
  const target = phase === "home" ? layout.homeLogo : layout.splash.logo;
  const width = target.h * AR;
  return (
    <div
      className="logo"
      aria-hidden="true"
      style={{
        left: layout.vw / 2 - width / 2,
        top: target.cy - target.h / 2,
        width,
        ...cssVars({ "--logo": `url(${ASSETS.logo})` }),
      }}
    >
      <img src={ASSETS.logo} alt="" draggable={false} />
      <div className="shine" />
    </div>
  );
}
