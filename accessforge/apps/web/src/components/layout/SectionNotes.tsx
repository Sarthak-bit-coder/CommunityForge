"use client";

import { usePathname } from "next/navigation";
import {
  COMMUNITY_DISCLAIMERS,
  DISCLAIMERS,
  HOME_DISCLAIMERS,
  SECTION_TAGLINE,
} from "@/lib/disclaimers";
import { sectionFor } from "@/lib/navigation";

// The shell's small print follows the side the visitor is on, so Community pages never
// carry the barrier and routing notes (and the Routes pages keep them on every page).
export function SectionTagline({ className }: { readonly className: string }) {
  return <p className={className}>{SECTION_TAGLINE[sectionFor(usePathname() ?? "/")]}</p>;
}

export function SectionDisclaimers() {
  const area = sectionFor(usePathname() ?? "/");
  const notes =
    area === "community" ? COMMUNITY_DISCLAIMERS : area === "home" ? HOME_DISCLAIMERS : DISCLAIMERS;
  return (
    <ol className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
      {notes.map((text, index) => (
        <li key={text} className="flex gap-4">
          <span
            aria-hidden="true"
            className="w-6 shrink-0 font-display font-semibold text-ink tabular-nums"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          {text}
        </li>
      ))}
    </ol>
  );
}
