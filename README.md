# Turathna (تراثنا) — landing / kiosk start page

Next.js (App Router) + JavaScript. Port of the original single-file HTML.

## Setup
1. All images are in `public/images/` except `hall.png` — add your hall photo there (see the README in that folder).
2. Open `src/config/scene.ts` and paste the real `G` and `AR` values from the original file
   (they were inside the base64 `const A=...` line). Placeholders are in there now.
3. `npm run dev`

## Structure
```
src/
  app/                layout.jsx (font, metadata, viewport) · page.jsx
  config/             scene.ts (geometry, pillows, hotspots, timings, asset paths) · site.ts (button routes)
  i18n/               translations.ts (ar / en)
  context/            Language · Layout · InfoCard · Kiosk (splash⇄home state machine, idle timer, input)
  hooks/              useSceneEngine (rAF 3D engine) · useReducedMotion · useWakeLock · usePreloadAssets · …
  lib/                layout.ts (pure layout maths) · sceneMath.ts · helpers
  components/
    KioskApp.tsx      providers + page shell
    splash/Splash     layout/Logo · GoldDust     ui/Dock · LangToggle · InfoCard · Toast
    scene/HomeScene   Carpet · Cabinet · Pillow · FloorShadows · Hotspots
  styles/             base · keyframes · splash · logo · home-scene · ui
```
Set the real destinations of the two buttons in `src/config/site.ts`.

## Routes
- `/` — the hall (splash → heritage hall), unchanged.
- `/hraf` — "حرف تراثنا": the three craft cards. Opened by the hall's primary button (`routes.journey` in `src/config/site.js`; point `makers` there instead if you prefer).
Card destinations: `routes.crafts` in the same file (`null` = "Coming soon" toast).
The language lives in the root layout, so the choice survives hall → /hraf → back.
