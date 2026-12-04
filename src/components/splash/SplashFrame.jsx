import { FRAME_ASSETS } from "@/config/scene";
import { computeFrame } from "@/lib/frame";
/**
 * Ornamental frame assembled from the small pieces in /public/images/frame.
 * Sizes follow the screen: bigger screen → bigger ornaments, smaller screen → smaller.
 * Pass `frame` (a computeFrame() result) when the caller already has it; otherwise it is computed from vw / vh / scale.
 */
export function SplashFrame({ vw, vh, scale = 1, frame }) {
  const f = frame ?? computeFrame(vw, vh, { scale });
  const tiles = Array.from({ length: f.side.count }, (_, i) => i);
  const px = (n) => `${Math.round(n * 100) / 100}px`;
  const piece = (src, style, flip) => (
    <img
      className={flip ? "sf sf-flip" : "sf"}
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      style={style}
    />
  );
  return (
    <div className="splash-frame" aria-hidden="true">
      {/* side strips (tall screens only) – drawn FIRST so the corners sit on top of them; every second tile is mirrored so the joins are seamless */}
      {f.side.count > 0 &&
        ["l", "r"].map((side) => (
          <div
            key={side}
            className="sf-side"
            style={{
              [side === "l" ? "left" : "right"]: 0,
              top: px(f.side.top),
              width: px(f.side.w),
              height: px(f.side.h),
            }}
          >
            {tiles.map((i) => (
              <i
                key={i}
                className={i % 2 ? "flip" : undefined}
                style={{
                  height: px(f.side.tileH),
                  backgroundImage: `url(${FRAME_ASSETS.side[side]})`,
                }}
              />
            ))}
          </div>
        ))}

      {piece(FRAME_ASSETS.corner.tl, {
        left: 0,
        top: 0,
        width: px(f.corner.w),
        height: px(f.corner.h),
      })}
      {piece(FRAME_ASSETS.corner.tr, {
        right: 0,
        top: 0,
        width: px(f.corner.w),
        height: px(f.corner.h),
      })}
      {piece(FRAME_ASSETS.corner.bl, {
        left: 0,
        bottom: 0,
        width: px(f.corner.w),
        height: px(f.corner.h),
      })}
      {piece(FRAME_ASSETS.corner.br, {
        right: 0,
        bottom: 0,
        width: px(f.corner.w),
        height: px(f.corner.h),
      })}
    </div>
  );
}
