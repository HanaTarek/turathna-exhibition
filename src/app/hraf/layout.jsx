/* only the crafts page downloads its own stylesheet */
import "@/styles/hraf.css";
/* the crafts hub wears the same border + header as the craft pages, which are styled in rugs.css */
import "@/styles/rugs.css";
/* loading screen + the hand-off rules. It MUST be imported here and not inside loading.jsx: a loading file's CSS
   is removed the moment the real page replaces it, and these rules are exactly what the real page needs then. */
import "@/styles/hraf-loading.css";
/* the announcement banner (also needed by the loading screen's placeholder, so it lives here too) */
import "@/styles/hraf-announcement.css";

export const metadata = {
  title: "حرف تراثنا | Our Heritage Crafts",
  description: "تعرّف على الحرف التراثية المصرية في معرض تراثنا: منتجاتها وخاماتها والورش التي تصنعها.",
};

export default function HrafLayout({ children }) {
  return children;
}
