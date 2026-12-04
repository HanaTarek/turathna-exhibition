import { ASSETS, G } from "@/config/scene";
import { INFO_TARGET_ATTR } from "@/context/InfoCardContext";
import { boxStyle } from "@/lib/box";
import { cssVars } from "@/lib/cssVars";
/** The floating rug. Layers: image · floor occlusion · rolled edge · tap ripple. */
export function Carpet({ ref, waveRef, onPointerDown }) {
  return (
    <div
      ref={ref}
      className="ob"
      style={{ ...boxStyle(G.car), ...cssVars({ "--carm": `url(${ASSETS.carpet})` }) }}
      {...{ [INFO_TARGET_ATTR]: "" }}
      onPointerDown={onPointerDown}
    >
      <img className="fn carpet" src={ASSETS.carpet} alt="" draggable={false} />
      <i className="occ cc" />
      <i className="occ rl">
        <b />
      </i>
      <i ref={waveRef} className="occ wv" />
    </div>
  );
}
