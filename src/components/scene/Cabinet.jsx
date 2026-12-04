import { ASSETS, G } from "@/config/scene";
import { INFO_TARGET_ATTR } from "@/context/InfoCardContext";
import { boxStyle } from "@/lib/box";
import { cssVars } from "@/lib/cssVars";
/** The Islamic-era cabinet that drops in. */
export function Cabinet({ ref, onPointerDown }) {
  return (
    <div
      ref={ref}
      className="ob"
      style={{ ...boxStyle(G.cab), ...cssVars({ "--cabm": `url(${ASSETS.cabinet})` }) }}
      {...{ [INFO_TARGET_ATTR]: "" }}
      onPointerDown={onPointerDown}
    >
      <img className="fn cab" src={ASSETS.cabinet} alt="" draggable={false} />
      <i className="sheen" />
      <i className="occ cb" />
    </div>
  );
}
