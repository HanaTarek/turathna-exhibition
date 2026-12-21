/**
 * Where the buttons and cards go.
 * - `null`            → shows the "Coming soon" toast
 * - "/journey"        → client-side navigation (internal route)
 * - "https://…"       → full page navigation
 */
export const SITE = {
  routes: {
    journey: "/hraf",
    makers: "/startups",
  },
  /** the exhibition year shown on /startups: change it for each new round */
  edition: 2026,
  /** show the "touch to begin" hint on the splash */
  showSplashHint: true,
};
