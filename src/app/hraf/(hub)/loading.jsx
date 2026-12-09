import { HrafLoading } from "@/components/hraf/HrafLoading";

/**
 * This file lives in the (hub) route group on purpose: a loading.jsx directly in app/hraf/ would ALSO wrap /hraf/[slug], so
 * opening a craft first flashed this hub placeholder and only then the craft's own (see [slug]/loading.jsx). In the group it
 * belongs to the hub page alone. The group name is not part of the URL.
 *
 * Next.js shows this file the instant someone navigates to /hraf, while page.jsx is still
 * fetching the crafts (`getCraftSummaries()`), and swaps it for the real page when the data is ready.
 * It sits inside hraf/layout.jsx, so hraf.css and rugs.css are already loaded.
 */
export default function Loading() {
  return <HrafLoading />;
}
