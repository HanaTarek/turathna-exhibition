import { ASSETS, G } from "@/config/scene";
import { boxStyle } from "@/lib/box";
/** Floor shadow of the floating carpet: its own silhouette, three blurred layers. */
export function CarpetShadow({ ref }) {
  return (
    <div ref={ref} className="sh shc" style={boxStyle(G.car)}>
      <img className="sc sc3" src={ASSETS.carpet} alt="" draggable={false} />
      <img className="sc sc2" src={ASSETS.carpet} alt="" draggable={false} />
      <img className="sc sc1" src={ASSETS.carpet} alt="" draggable={false} />
    </div>
  );
}
/** Cast shadow + ambient occlusion + foot contacts + dust puffs of the cabinet. */
export function CabinetShadow({ ref }) {
  return (
    <div ref={ref} className="sh shb" style={boxStyle(G.cab)}>
      <img className="cs2" src={ASSETS.cabinet} alt="" draggable={false} />
      <img className="cs" src={ASSETS.cabinet} alt="" draggable={false} />
      <i className="ao" />
      <i className="ft ft1" />
      <i className="ft ft2" />
      <i className="ft ft3" />
      <i className="dp dp1" />
      <i className="dp dp2" />
      <i className="dp dp3" />
    </div>
  );
}
