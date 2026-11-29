import Link from "next/link";
import { NAV_ITEMS, NAV_SECTIONS, type NavSectionId } from "@/lib/navigation";

// What each door leads to, in the visitor's words. Links come from the navigation list, so a
// renamed or removed page can't leave a dead link here.
const DOORS: Record<NavSectionId, { readonly title: string; readonly links: readonly string[] }> = {
  community: {
    title: "Know what's happening on your street",
    links: ["/incidents", "/lost-found", "/notifications"],
  },
  routes: {
    title: "Fix the sidewalks that reconnect the most trips",
    links: ["/barriers", "/report", "/planner"],
  },
};

// The two apps as two doors. Each card is one large target into that app's home, with
// shortcuts to its main pages underneath.
export function AppDoors() {
  return (
    <ul aria-label="Choose an app" className="grid gap-5 md:grid-cols-2">
      {NAV_SECTIONS.map((section, index) => {
        const door = DOORS[section.id];
        const headingId = `door-${section.id}`;
        return (
          <li
            key={section.id}
            className="af-rise group relative flex flex-col af-panel p-6 transition-[border-color,box-shadow] duration-150 hover:border-ink hover:shadow-lift sm:p-7"
            style={{ animationDelay: `${280 + index * 80}ms` }}
          >
            <p className="af-eyebrow">{section.label}</p>
            <h2 id={headingId} className="af-display mt-4 text-3xl leading-tight sm:text-[2.1rem]">
              <Link
                href={section.href}
                className="after:absolute after:inset-0 after:rounded-2xl after:content-['']"
              >
                {door.title}
              </Link>
            </h2>
            <p className="mt-3 leading-relaxed text-muted">{section.description}</p>
            <ul
              aria-labelledby={headingId}
              className="relative z-10 mt-6 flex flex-col border-t border-line"
            >
              {door.links.map((href) => {
                const item = NAV_ITEMS.find((candidate) => candidate.href === href)!;
                return (
                  <li key={href} className="border-b border-line">
                    <Link
                      href={href}
                      className="flex min-h-11 items-center justify-between gap-4 py-2 font-semibold text-ink transition-colors hover:text-accent"
                    >
                      {item.label}
                      <span aria-hidden="true" className="text-accent">
                        →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 font-semibold text-accent" aria-hidden="true">
              Open {section.label}{" "}
              <span className="inline-block transition-transform duration-150 group-hover:translate-x-1">
                →
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
