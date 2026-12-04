/* only the crafts page downloads its own stylesheet */
import "@/styles/hraf.css";
/* the crafts hub wears the same border + header as the craft pages, which are styled in rugs.css */
import "@/styles/rugs.css";

export const metadata = { title: "حرف تراثنا | Our Heritage Crafts" };

export default function HrafLayout({ children }) {
  return children;
}
