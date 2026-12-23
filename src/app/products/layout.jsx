/* this route draws the craft page behind the pop-up, so it loads the same stylesheets the craft route does
   (app/hraf/layout.jsx + app/hraf/[slug]/layout.jsx), in the same order, product.css last */
import "@/styles/hraf.css";
import "@/styles/rugs.css";
import "@/styles/hraf-loading.css";
import "@/styles/hraf-announcement.css";
import "@/styles/craft-loading.css";
import "@/styles/product.css";
import "@/styles/modern.css";
import "@/styles/dialog-modern.css";

export default function ProductsLayout({ children }) {
  return children;
}
