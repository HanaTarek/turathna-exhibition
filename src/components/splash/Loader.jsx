/**
 * The lotus emblem: seven line-art paths (crown petal, outer petals, inner petals, stem).
 *
 * tone="gold" (default) — every line takes the colour the caller gives the <svg> (`stroke` in CSS), so the small
 *                          indicators (status pills, button spinner, waiting hint) stay golden.
 * tone="duo"            — the yellow + blue version used when entering the site: each path carries its own colour.
 *
 * Every path has pathLength="1", so CSS can draw the lines in with stroke-dasharray / stroke-dashoffset.
 */
const LOTUS = [
  ["M1068.09 571.199C1068.09 571.199 1197.59 703.699 1220.59 744.199C1220.59 744.199 1321.09 386.199 1489.59 187.199C1489.59 187.199 1763.59 591.199 1763.59 744.199C1763.59 744.199 1883.59 579.199 1914.59 571.199C1923.59 550.199 1619.59 119.699 1489.59 3.69922C1469.09 31.6992 1168.59 354.699 1068.09 571.199Z", "#C69843"],
  ["M725.556 864.699C818.966 1100.01 887.028 1342.28 947.594 1398.7C977.006 1354.14 1075.77 1302.08 1208.49 1268.05C1216.41 1266.02 1224.44 1264.06 1232.59 1262.16C1383.34 1227.1 1572.84 1215.83 1753.59 1262.63M1731.74 920.699C1665.01 601.579 1498.09 328.699 1498.09 328.699C1395.11 446.353 1302.45 696.657 1256.58 920.699C1228.96 1055.61 1218.31 1181 1232.59 1262.16M1753.59 1262.63C1766.16 1149.45 1755.07 1032.25 1731.74 920.699M1731.74 920.699C2018.59 414.699 2537.09 414.699 2537.09 414.699C2406.44 504.158 2328.67 675.97 2261.6 859.919C2191.1 1053.29 2132.43 1260.07 2036.59 1398.7C1956.02 1336.35 1866.2 1294.35 1773.59 1268.05C1766.94 1266.16 1760.27 1264.36 1753.59 1262.63M1773.59 1268.05C1773.59 1268.05 1904.59 920.699 2261.6 859.919M1256.58 920.699C1232.59 910.699 1048.09 449.199 440.094 409.699C558.071 489.021 650.087 674.586 725.556 864.699M725.556 864.699C725.556 864.699 1045.09 902.699 1208.49 1268.05", "#07565B"],
  ["M1707.09 1740.19C2169.09 1494.19 2223.09 1165.19 2327.59 877.693C2392.59 849.196 2625.59 659.693 2957.59 817.693C2497.59 906.199 2455.59 1507.7 1707.09 1740.19Z", "#034555"],
  ["M1494.59 1732.67C1494.59 1732.67 1398.59 1393.17 1297.09 1338.67C1376.09 1311.7 1538.59 1302.2 1685.09 1338.67C1685.09 1338.67 1563.59 1443.7 1494.59 1732.67ZM1297.09 1732.67C1297.09 1705.2 1062.09 1496.2 1002.09 1452.7C1002.09 1452.7 1129.09 1361.2 1223.09 1353.7C1264.09 1381.2 1405.59 1605.7 1446.09 1732.67C1456.09 1767.2 1486.09 1885.7 1494.59 1900.7L1541.09 1732.67C1564.59 1626.2 1711.59 1384.2 1762.59 1353.7C1813.59 1363.7 1956.59 1419.2 1981.09 1452.7C1959.59 1477.2 1700.09 1693.2 1685.09 1732.67C1685.09 1732.67 1532.09 1948.7 1528.09 2119.7V2730.2L1446.09 2800.7V2119.7C1446.09 1900.7 1297.09 1732.67 1297.09 1732.67Z", "#C88A20"],
  ["M1273.09 1740.2C811.094 1494.12 757.094 1165.02 652.594 877.427C587.594 848.92 354.594 659.358 22.5938 817.408C482.594 905.942 524.594 1507.63 1273.09 1740.2Z", "#034555"],
  ["M1592.17 2415.68C1554.17 2056.69 2293.09 1310.7 2976.67 1877.18C2648.59 1728.7 1713.09 1987.7 1592.17 2415.68Z", "#114256"],
  ["M1386.1 2415.2C1424.1 2056.24 685.174 1310.3 1.59381 1876.74C329.673 1728.27 1265.18 1987.25 1386.1 2415.2Z", "#114256"],
];

export function LoaderShape({ className, tone = "gold" }) {
  return (
    <svg className={className} viewBox="0 0 2979 2807" fill="none" aria-hidden="true" focusable="false">
      {LOTUS.map(([d, color], i) => (
        <path key={i} pathLength="1" d={d} stroke={tone === "duo" ? color : undefined} />
      ))}
    </svg>
  );
}

/**
 * Loading screen. It is part of the server-rendered HTML, so it is visible before JavaScript has loaded.
 * It fades out when the `.kiosk` wrapper gets the `ready` class. Animations use CSS transforms only.
 * This is the "entering the site" screen, so it gets the yellow + blue lotus.
 */
export function Loader({ progress, done, className = "" }) {
  return (
    <div className={`loader ${className}`} role="status" aria-hidden={done}>
      <LoaderShape className="loader-shape" tone="duo" />
      <b>جارٍ التحميل…</b>
      <span lang="en" dir="ltr">
        Loading
      </span>
      {progress !== undefined && (
        <div className="loader-bar" aria-hidden="true">
          <i style={{ transform: `scaleX(${progress})` }} />
        </div>
      )}
    </div>
  );
}
