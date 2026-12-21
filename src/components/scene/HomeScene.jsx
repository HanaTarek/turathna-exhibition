"use client";
import { useEffect, useRef, useState } from "react";
import { ASSETS, PILLOWS, TIMING } from "@/config/scene";
import { useInfoCard } from "@/context/InfoCardContext";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { useReadyLayout } from "@/context/LayoutContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useSceneEngine, useSceneRefs } from "@/hooks/useSceneEngine";
import { buzz } from "@/lib/haptics";
import { cssVars } from "@/lib/cssVars";
import { cx } from "@/lib/cx";
import { Cabinet } from "./Cabinet";
import { Carpet } from "./Carpet";
import { CabinetShadow, CarpetShadow } from "./FloorShadows";
import { Hotspots } from "./Hotspots";
import { Pillow } from "./Pillow";
/**
 * The "heritage hall": photo backdrop + carpet, cabinet and cushions that
 * drop in and react to touch / pointer with depth parallax.
 */
export function HomeScene() {
  const layout = useReadyLayout();
  const { phase, reportHallReady } = useKiosk();
  const { t } = useLanguage();
  const { show } = useInfoCard();
  const reducedMotion = useReducedMotion();
  const refs = useSceneRefs();
  const {
    backdrop,
    backdropFade,
    carpetShadow,
    cabinetShadow,
    carpet,
    cabinet,
    wave,
    registerPillow,
  } = refs;
  /* the hall photo fades in when it is ready (cream shows meanwhile); handles an already-cached image too */
  const [hallLoaded, setHallLoaded] = useState(false);
  const stage = useRef(null);
  /* The hall photo is revealed once every image in the scene is decoded, so the furniture never shows on an empty wall.
     (Holding the hall CLOSED until then is KioskContext's job: see goHome.) A failed image never blocks. */
  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    let cancelled = false;
    const images = Array.from(root.querySelectorAll("img"));
    Promise.all(images.map((img) => img.decode().catch(() => undefined))).then(
      () => {
        if (cancelled) return;
        setHallLoaded(true);
        reportHallReady(); // lets the loading screen after the touch finish
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reportHallReady]);
  /* the entrance animation starts a moment after the splash lifts */
  const [startedAt, setStartedAt] = useState(null);
  useEffect(() => {
    if (phase !== "home") return;
    const id = setTimeout(
      () => setStartedAt(performance.now()),
      TIMING.sceneStartDelayMs,
    );
    return () => {
      clearTimeout(id);
      setStartedAt(null);
    };
  }, [phase]);
  const on = phase === "home" && startedAt != null;

  /* "tap the objects": goes after the first tap, comes back for the next visitor */
  const [tapped, setTapped] = useState(false);
  useEffect(() => {
    if (phase !== "home") setTapped(false);
  }, [phase]);
  const engine = useSceneEngine({
    refs,
    layout,
    startedAt: on ? startedAt : null,
    reducedMotion,
  });
  const { scene, halo, u, homeLogo } = layout;
  // just above the back bench, but never under the logo
  const hintTop = Math.max(
    scene.top + scene.height * 0.455,
    homeLogo.cy + homeLogo.h / 2 + 24,
  );
  return (
    <main
      className={cx("home", on && "on")}
      aria-label={t.homeAria}
      style={cssVars({
        "--hx": `${halo.x}px`,
        "--hy": `${halo.y}px`,
        "--hrx": `${halo.rx}px`,
        "--hry": `${halo.ry}px`,
      })}
    >
      <div
        ref={stage}
        className={cx("home-stage", scene.fit && "fit")}
        aria-hidden="true"
        style={{
          left: scene.left,
          top: scene.top,
          width: scene.width,
          height: scene.height,
          ...cssVars({ "--u": `${u}px` }),
        }}
      >
        <img
          ref={backdrop}
          className={cx("hb", hallLoaded && "loaded")}
          src={ASSETS.hall}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={() => setHallLoaded(true)}
        />
        <i ref={backdropFade} className="hfade" />

        <CarpetShadow ref={carpetShadow} />
        <CabinetShadow ref={cabinetShadow} />

        <Carpet
          ref={carpet}
          waveRef={wave}
          onPointerDown={(e) => {
            engine.tapCarpet(e.clientX);
            buzz(12);
            if (on) {
              setTapped(true);
              show("car", e.currentTarget, e.clientX);
            }
          }}
        />

        <Hotspots />

        <Cabinet
          ref={cabinet}
          onPointerDown={(e) => {
            engine.tapCabinet();
            buzz(12);
            if (on) {
              setTapped(true);
              show("cab", e.currentTarget);
            }
          }}
        />

        {PILLOWS.map((config, i) => (
          <Pillow
            key={i}
            index={i}
            config={config}
            register={registerPillow}
            onTap={(index, el, visible) => {
              engine.tapPillow(index);
              buzz(10);
              if (on && visible) {
                setTapped(true);
                show("pil", el);
              }
            }}
          />
        ))}
      </div>

      <p
        className={cx("tap-hint", on && !tapped && "is-on")}
        style={{ top: hintTop }}
        aria-hidden={tapped}
      >
        {t.tapHint}
      </p>
    </main>
  );
}
