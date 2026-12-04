import { useEffect, useRef } from "react";
import { ASSETS } from "@/config/scene";
import { INFO_TARGET_ATTR } from "@/context/InfoCardContext";
import { cssVars } from "@/lib/cssVars";
import { setPillowAngle } from "@/lib/sceneMath";
/**
 * One cushion: 4 photographed angles cross-faded by view angle (a true turntable).
 * Position / opacity / transform are driven per frame by `useSceneEngine`.
 */
export function Pillow({ index, config: p, register, onTap }) {
  const el = useRef(null);
  const pf = useRef(null);
  const sp = useRef(null);
  const frames = useRef([]);
  useEffect(() => {
    const handles = {
      el: el.current,
      pf: pf.current,
      sp: sp.current,
      frames: frames.current.filter(Boolean),
    };
    setPillowAngle(handles, p.a);
    register(index, handles);
    return () => register(index, null);
  }, [index, p.a, register]);
  return (
    <>
      {/* contact shadow on the bench */}
      <i ref={sp} className="sp" style={{ left: `${p.x}%`, top: `${p.y}%`, ...cssVars({ "--w": p.w }) }} />
      <div
        ref={el}
        className="ob pl"
        style={{ zIndex: p.z, rotate: `${p.rz}deg`, left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%` }}
        {...{ [INFO_TARGET_ATTR]: "" }}
        onPointerDown={() => el.current && onTap(index, el.current, Number(el.current.style.opacity) > 0.5)}
      >
        <div ref={pf} className="pf">
          {ASSETS.pillows.map((src, i) => (
            <img
              key={src}
              ref={(node) => {
                frames.current[i] = node;
              }}
              src={src}
              alt=""
              draggable={false}
            />
          ))}
        </div>
      </div>
    </>
  );
}
