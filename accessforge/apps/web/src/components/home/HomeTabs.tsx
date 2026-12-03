"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { NAV_SECTIONS, type NavSectionId } from "@/lib/navigation";

type HomeTabsProps = {
  /** One server-rendered panel per app; only the selected one is mounted. */
  readonly panels: Readonly<Record<NavSectionId, ReactNode>>;
};

/** The two apps as tabs on the home page, following the ARIA tabs pattern. */
export function HomeTabs({ panels }: HomeTabsProps) {
  const [active, setActive] = useState<NavSectionId>(NAV_SECTIONS[0].id);
  const tabRefs = useRef<Partial<Record<NavSectionId, HTMLButtonElement | null>>>({});

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = NAV_SECTIONS.length - 1;
    const target =
      event.key === "ArrowRight"
        ? (index + 1) % NAV_SECTIONS.length
        : event.key === "ArrowLeft"
          ? (index + last) % NAV_SECTIONS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1;
    if (target < 0) return;
    event.preventDefault();
    const next = NAV_SECTIONS[target]!.id;
    setActive(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section aria-labelledby="home-tabs-heading" className="border-t border-line pt-14">
      <h2 id="home-tabs-heading" className="af-h2">
        What is in each app
      </h2>
      <div
        role="tablist"
        aria-label="Apps"
        className="mt-6 inline-grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1 shadow-card"
      >
        {NAV_SECTIONS.map((section, index) => {
          const selected = section.id === active;
          return (
            <button
              key={section.id}
              ref={(node) => {
                tabRefs.current[section.id] = node;
              }}
              type="button"
              role="tab"
              id={`home-tab-${section.id}`}
              aria-selected={selected}
              aria-controls={selected ? `home-panel-${section.id}` : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(section.id)}
              onKeyDown={(event) => moveTab(event, index)}
              className={`min-h-11 min-w-36 rounded-lg px-5 font-semibold transition-colors duration-150 ${
                selected ? "bg-ink text-surface" : "text-muted hover:bg-canvas hover:text-ink"
              }`}
            >
              {section.label}
            </button>
          );
        })}
      </div>
      {NAV_SECTIONS.map((section) =>
        section.id === active ? (
          <div
            key={section.id}
            role="tabpanel"
            id={`home-panel-${section.id}`}
            aria-labelledby={`home-tab-${section.id}`}
            tabIndex={0}
            className="mt-10"
          >
            {panels[section.id]}
          </div>
        ) : null,
      )}
    </section>
  );
}
