/** `{l,t,w,h}` (percent) → absolute-position style. */
export const boxStyle = (b) => ({
  left: `${b.l}%`,
  top: `${b.t}%`,
  width: `${b.w}%`,
  height: `${b.h}%`,
});
