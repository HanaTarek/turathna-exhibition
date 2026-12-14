/** The gold emblem, shared by the loading screen and the hall buttons. */
export function LoaderShape({ className }) {
  return (
    <svg className={className} viewBox="0 0 486 460" aria-hidden="true">
      <path pathLength="1" d="M255.94 424.519C243.44 317.55 371.94 134.049 483.94 272.519C483.94 272.519 306.94 186.552 255.94 424.519ZM242.94 454.552L249.44 444.052C249.44 444.052 249.44 258.052 277.44 248.552C320.94 213.552 358.94 114.552 415.44 96.5518C415.44 96.5518 322.44 60.0518 277.44 161.552C277.44 161.552 273.94 70.0547 242.44 31.5547C242.44 31.5547 205.44 93.0547 207.94 161.552C207.94 161.552 177.94 64.0547 68.4399 96.5518C127.44 117.055 181.44 238.055 207.94 248.552C207.94 248.552 242.94 293.055 236.44 444.052L242.94 454.552ZM197.44 120.555C197.44 120.555 166.44 58.0547 137.44 55.0547C137.44 55.0547 165.94 30.0547 201.44 37.0547C214.94 16.0547 216.44 31.5547 242.44 3.55469C263.44 23.5547 278.94 21.0547 281.94 37.0547C281.94 37.0547 326.94 31.5547 345.44 55.5547C345.44 55.5547 304.44 80.5547 286.94 120.555C286.94 120.555 278.44 55.5547 242.44 13.0547C242.44 13.0547 204.44 56.5547 197.44 120.555ZM230.94 424.519C249.44 314.555 110.44 139.055 1.93988 272.519C16.9399 261.555 188.94 198.555 230.94 424.519Z" />
    </svg>
  );
}

/**
 * Loading screen. It is part of the server-rendered HTML, so it is visible before JavaScript has loaded.
 * It fades out when the `.kiosk` wrapper gets the `ready` class. Animations use CSS transforms only.
 */
export function Loader({ progress, done, className = "" }) {
  return (
    <div className={`loader ${className}`} role="status" aria-hidden={done}>
      <LoaderShape className="loader-shape" />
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
