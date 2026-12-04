import { HOTSPOTS } from "@/config/scene";
/** Pulsing gold dots that invite a tap. */
export function Hotspots() {
  return (
    <>
      {HOTSPOTS.map((h) => (
        <i key={`${h.x}-${h.y}`} className="hs" style={{ left: `${h.x}%`, top: `${h.y}%` }} />
      ))}
    </>
  );
}
