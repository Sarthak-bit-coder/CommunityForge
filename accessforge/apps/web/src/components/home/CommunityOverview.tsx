import Link from "next/link";
import { GROUP_SECTION, NAV_GROUPS, NAV_ITEMS } from "@/lib/navigation";

/** The Community side of the home tabs: every Community page, grouped, in the visitor's words. */
export function CommunityOverview() {
  const groups = NAV_GROUPS.filter((group) => GROUP_SECTION[group] === "community");
  return (
    <div className="grid gap-12 md:grid-cols-2">
      {groups.map((group) => {
        const headingId = `community-group-${group.toLowerCase().replaceAll(" ", "-")}`;
        return (
          <section key={group} aria-labelledby={headingId}>
            <h3 id={headingId} className="text-sm font-bold text-ink">
              {group}
            </h3>
            <ul className="mt-3 border-t-2 border-ink">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => (
                <li key={item.href} className="border-b border-line">
                  <Link
                    href={item.href}
                    className="group flex min-h-11 flex-col gap-1 py-4 transition-colors"
                  >
                    <span className="af-display text-xl group-hover:text-accent">{item.label}</span>
                    <span className="leading-relaxed text-muted">{item.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
