"use client";
import { useRef } from "react";
import { ExhibitionHeading } from "@/components/ui/ExhibitionHeading";
import { useLayout } from "@/context/LayoutContext";
import { useElementHeight } from "@/hooks/useElementHeight";

/** Exhibition name, edition, dates and venue, just below the logo on the home screen. */
export function HomeTitle({ about }) {
  const root = useRef(null);
  const { layout, setTitleHeight } = useLayout();
  useElementHeight(root, setTitleHeight);
  const { cy, h } = layout.homeLogo;
  return (
    <div ref={root} className="ui home-title" style={{ top: cy + h / 2 + 6 }}>
      <ExhibitionHeading about={about} as="h1" />
    </div>
  );
}
