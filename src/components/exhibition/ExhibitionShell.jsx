"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { LangToggle } from "@/components/ui/LangToggle";
import { CROWN } from "@/config/crafts";
import { AR, ASSETS, FRAME_ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { LayoutProvider, useLayout } from "@/context/LayoutContext";
import { useIdleReset } from "@/hooks/useIdleReset";
import { useWakeLock } from "@/hooks/useWakeLock";
import { cssVars } from "@/lib/cssVars";
import { computeFrame } from "@/lib/frame";

/** Same frame, logo and header as the craft pages. */
export function ExhibitionShell(props) {
  return (
    <LayoutProvider>
      <Shell {...props} />
    </LayoutProvider>
  );
}

function Shell({ title, tag, backHref, backLabel, children }) {
  const { t, setLang } = useLanguage();
  const { layout } = useLayout();
  const router = useRouter();
  useWakeLock();
  useIdleReset(
    useCallback(() => {
      setLang("ar");
      router.push("/");
    }, [router, setLang]),
  );
  const frame = useMemo(
    () => layout && computeFrame(layout.vw, layout.vh, { scale: layout.portrait ? 0.46 : 0.5 }),
    [layout],
  );
  const lotus = (side) => (
    <img className={`rg-orn-lotus rg-orn-lotus--${side}`} src={CROWN.src} width={CROWN.w} height={CROWN.h} alt="" />
  );
  return (
    <main className="rg" style={frame ? cssVars({ "--fw": `${frame.corner.w}px`, "--fh": `${frame.corner.h}px` }) : undefined}>
      <div className="rg-wrap">
        {frame &&
          ["tl", "tr", "bl", "br"].map((pos) => (
            <img key={pos} className={`rg-orn rg-orn--${pos}`} src={FRAME_ASSETS.corner[pos]} alt="" width={frame.corner.w} height={frame.corner.h} />
          ))}
        <div className="rg-page">
          <header className="rg-head">
            <Link href="/" className="rg-logo-link">
              <Image className="rg-logo" src={ASSETS.logo} width={1000} height={Math.round(1000 / AR)} alt="تراثنا · Turathna" loading="eager" />
            </Link>
            <nav className="rg-bar" aria-label={t.mainNavAria}>
              <Link href={backHref} className="lang-toggle">{backLabel}</Link>
              <LangToggle />
            </nav>
            <div className="rg-titlebar" dir="ltr">
              {lotus("l")}
              <h1 className="rg-title" dir="auto">{title}</h1>
              {lotus("r")}
            </div>
            {tag && <p className="rg-tag">{tag}</p>}
          </header>
          {children}
        </div>
      </div>
    </main>
  );
}
