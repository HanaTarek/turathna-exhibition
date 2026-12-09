import { HrafLoading } from "@/components/hraf/HrafLoading";

/**
 * Next.js shows this file the instant someone navigates to /hraf, while page.jsx is still
 * fetching the crafts (`getCraftSummaries()`), and swaps it for the real page when the data is ready.
 * It sits inside hraf/layout.jsx, so hraf.css and rugs.css are already loaded.
 */
export default function Loading() {
  return <HrafLoading />;
}
