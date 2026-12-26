// Put this file in your main project folder OR your Sanity studio folder, then:
//   node cleanup-unused.mjs            (preview only)
//   node cleanup-unused.mjs --delete   (really delete)
import { existsSync, rmSync } from "node:fs";

const WEBSITE = [
  "public/videos/rugs/carpet-talent-abr.zip",
  "public/images/hall.webp",
  "public/images/crown2.webp",
  "public/rug-band-tile2.svg",
  ...["carpet-talent", "carpet_talent__qr", "carpets-talent-logo", "report-1", "report-2",
    "tashuqat-logo", "tashuqat", "tashuqattextiles_qr"].map((n) => `public/images/rugs/${n}.webp`),
  "src/components/about/cueSlot.js",
  "src/components/about/ui/SiteNav.jsx",
  "src/components/craft/ItemViewer.jsx",
  "src/components/craft/ModelViewer.jsx",
  "src/components/craft/RugArTry.jsx",
  "src/components/craft/RugsScreen.jsx",
  "src/components/layout/GoldDust.jsx",
  "src/components/layout/HomeTitle.jsx",
  "src/config/rugs.js",
  "src/hooks/useHallSettled.js",
  "src/styles/item-viewer.css",
];
const STUDIO = ["dist"]; // build output, recreated by `sanity build` / `sanity deploy`

const list = existsSync("sanity.config.ts") ? STUDIO : existsSync("next.config.mjs") ? WEBSITE : null;
if (!list) {
  console.error("Run this inside the website folder or the Sanity studio folder.");
  process.exit(1);
}
const apply = process.argv.includes("--delete");
for (const path of list.filter((p) => existsSync(p))) {
  if (apply) rmSync(path, { recursive: true });
  console.log(`${apply ? "deleted" : "would delete"}: ${path}`);
}
