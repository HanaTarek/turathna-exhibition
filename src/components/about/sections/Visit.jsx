"use client";
import { useRoundStatus } from "@/components/ui/RoundStatus";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { QrCode } from "../ui/QrCode";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

/** Plan a visit: the practical lines and, when the Studio gives a link, a QR code to take it away on a phone. */
export function Visit({ visit }) {
  const { t, lang } = useLanguage();
  const { round, status } = useRoundStatus();
  if (!visit.rows.length && !visit.qrUrl) return null;
  if (round?.startDate && (!status || status.phase === "past")) return null; // nothing to plan until the next round
  const caption = visit.qrCaption ? pick(visit.qrCaption, lang) : t.aboutScanHint;
  return (
    <section className="ab-sec">
      <SectionHead head={visit} />
      <Reveal className="ab-visit">
        {visit.rows.length > 0 && (
          <dl className="ab-visit__rows">
            {visit.rows.map((r, i) => (
              <div key={i}>
                <dt>{pick(r.label, lang)}</dt>
                <dd>{pick(r.value, lang)}</dd>
              </div>
            ))}
          </dl>
        )}
        {visit.qrUrl && (
          <figure className="ab-visit__qr">
            <QrCode url={visit.qrUrl} label={caption} />
            <figcaption>{caption}</figcaption>
          </figure>
        )}
      </Reveal>
    </section>
  );
}
