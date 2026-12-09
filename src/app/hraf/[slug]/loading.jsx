import { CraftLoading } from "@/components/craft/CraftLoading";

/**
 * Shown the instant someone opens /hraf/[slug], while page.jsx is fetching the craft. Without this file Next would
 * fall back to ../loading.jsx, which is the crafts HUB's placeholder (a row of cards), not the shape of a craft page.
 */
export default function Loading() {
  return <CraftLoading />;
}
