"use client";
import { SITE } from "@/config/site";
import { useKiosk } from "@/context/KioskContext";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";

/** Every bilingual text inside the About content, in page order (figures keep their numbers). */
function lines(node, lang, out = []) {
  if (Array.isArray(node)) node.forEach((child) => lines(child, lang, out));
  else if (node && typeof node === "object") {
    // tag lists: { ar: [...], en: [...] }
    if (Array.isArray(node.ar) || Array.isArray(node.en)) out.push(pick(node, lang).join("، "));
    else if (typeof node.ar === "string" || typeof node.en === "string") out.push(pick(node, lang));
    else {
      const figure = typeof node.value === "number" ? `${node.prefix}${node.value}${node.suffix}` : typeof node.percent === "number" ? `${node.percent}%` : null;
      if (figure) out.push(figure);
      Object.values(node).forEach((child) => lines(child, lang, out));
    }
  }
  return out.filter(Boolean);
}

/**
 * The hall's and About's words in the server HTML, for search engines and screen readers. Nothing is visible.
 * The hall is drawn only in the browser, so until a visitor enters it this is the page's text.
 * Keep it to what visitors can really see. Removed once the real screens are up, so nothing is read twice.
 */
export function HomeText({ about }) {
  const { phase } = useKiosk();
  const { t, lang } = useLanguage();
  if (phase === "home") return null;
  return (
    <div className="sr-only">
      <p>{t.exhibitionName}</p>
      <nav>
        {["journey", "makers"].map((name) =>
          SITE.routes[name] ? (
            <a key={name} href={SITE.routes[name]} tabIndex={-1}>
              {t[name]}
            </a>
          ) : null,
        )}
      </nav>
      {about && lines(about, lang).map((line, i) => <p key={i}>{line}</p>)}
    </div>
  );
}
