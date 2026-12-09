// PLACE AT: src/app/hraf/[slug]/layout.jsx  (NEW FILE – replaces src/app/hraf/rugs/layout.jsx)
/* only the craft pages download this stylesheet (the crafts hub's hraf.css comes from the parent layout) */
import "@/styles/rugs.css";
/* the craft page's own loading placeholder (loading.jsx next to page.jsx) */
import "@/styles/craft-loading.css";

export default function CraftLayout({ children }) {
  return children;
}
