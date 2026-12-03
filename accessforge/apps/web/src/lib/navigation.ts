/** The site is two apps in one: neighborhood issues, and accessible-route issues. */
export const NAV_SECTIONS = [
  {
    id: "community",
    label: "Community",
    href: "/community",
    description: "Incidents, lost and found, updates and alerts for your neighborhood.",
  },
  {
    id: "routes",
    label: "Routes",
    href: "/routes",
    description: "Sidewalk barriers, repair planning and route analysis for the Fremont pilot.",
  },
] as const;
export type NavSectionId = (typeof NAV_SECTIONS)[number]["id"];
/** Where a page sits: one of the two apps, or the shared home page. */
export type NavArea = NavSectionId | "home";

export const NAV_GROUPS = [
  "Start",
  "Neighborhood",
  "About Community",
  "Barriers",
  "Review and plan",
  "About the pilot",
  "You",
  "About",
] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];

/** Which section's sidebar shows each group ("all": every sidebar). */
export const GROUP_SECTION: Record<NavGroup, NavSectionId | "all"> = {
  Start: "all",
  Neighborhood: "community",
  "About Community": "community",
  Barriers: "routes",
  "Review and plan": "routes",
  "About the pilot": "routes",
  You: "all",
  About: "all",
};

export type NavItem = {
  readonly href: string;
  readonly group: NavGroup;
  readonly label: string;
  readonly description: string;
  /** Page heading when it differs from the short navigation label. */
  readonly heading?: string;
};

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    group: "Start",
    label: "Home",
    description:
      "Both apps in one place: neighborhood alerts, and sidewalk repairs that reconnect routes.",
    heading: "Your neighborhood and its sidewalks, in one place",
  },
  {
    href: "/dashboard",
    group: "Start",
    label: "Combined board",
    description:
      "Community and Routes numbers side by side, with a link to every page in both apps.",
    heading: "Combined dashboard",
  },
  {
    href: "/barriers",
    group: "Barriers",
    label: "Barriers",
    description: "Known sidewalk barriers in the pilot area, as a list and a map.",
  },
  {
    href: "/report",
    group: "Barriers",
    label: "Report a barrier",
    description: "Tell us about a barrier you found.",
  },
  {
    href: "/trips",
    group: "Barriers",
    label: "Community Trips",
    description:
      "Nominate a trip between public Fremont landmarks and explore trips saved by the community.",
  },
  {
    href: "/incidents",
    group: "Neighborhood",
    label: "Incidents",
    description:
      "Crashes, fires, hazards and break-ins reported by neighbors and local news, on a map.",
    heading: "What's happening nearby",
  },
  {
    href: "/lost-found",
    group: "Neighborhood",
    label: "Lost and found",
    description: "Post a lost or found item. Neighbors in the ZIP code get an alert.",
  },
  {
    href: "/updates",
    group: "Neighborhood",
    label: "Updates",
    description: "Announcements from neighborhood admins.",
  },
  {
    href: "/notifications",
    group: "Neighborhood",
    label: "Alerts",
    description: "Every alert sent to you, also delivered by email, SMS, WhatsApp or Telegram.",
    heading: "Your alerts",
  },
  {
    href: "/community/pilot",
    group: "About Community",
    label: "Community dashboard",
    description:
      "Incident, lost and found and alert counts, where the data comes from, and its limits.",
    heading: "Community pilot dashboard",
  },
  {
    href: "/verify",
    group: "Review and plan",
    label: "Verification queue",
    description: "Barriers waiting for a trained verifier to check them on site.",
  },
  {
    href: "/planner",
    group: "Review and plan",
    label: "Repair planner",
    description: "Compare which repairs to fund first within a budget.",
  },
  {
    href: "/routes/analysis",
    group: "Review and plan",
    label: "Route analysis",
    description: "Check a modeled route for a traveler, and what recommended repairs change.",
  },
  {
    href: "/pilot",
    group: "About the pilot",
    label: "Pilot dashboard",
    description: "Report counts, data sources, methods, and limits for the Fremont pilot.",
  },
  {
    href: "/account",
    group: "You",
    label: "Account",
    description: "One account for both apps: sign in, set your ZIP code, alerts and Routes access.",
  },
  {
    href: "/admin",
    group: "You",
    label: "Admin",
    description:
      "For admins: announcements and news, reviewers, report moderation and the audit log.",
  },
  {
    href: "/accessibility",
    group: "About",
    label: "Accessibility",
    description: "How we approach accessibility across CommunityForge.",
  },
];

export function findNavItem(href: string): NavItem {
  const item = NAV_ITEMS.find((candidate) => candidate.href === href);
  if (!item) throw new Error(`No navigation item for ${href}`);
  return item;
}

/** The area a page belongs to; pages outside the list (and section homes) fall back sensibly. */
export function sectionFor(pathname: string): NavArea {
  if (pathname === "/") return "home";
  if (isCurrentPath(pathname, "/community")) return "community";
  const item = NAV_ITEMS.find(
    (candidate) => candidate.href !== "/" && isCurrentPath(pathname, candidate.href),
  );
  const area = item ? GROUP_SECTION[item.group] : "routes";
  // Shared pages (account, admin, accessibility) belong to neither app.
  return area === "all" ? "home" : area;
}

/**
 * Groups listed in a sidebar: the shared Start group, then the area's own groups. The home
 * area belongs to both apps, so its sidebar lists every group.
 */
export function groupsFor(area: NavArea): NavGroup[] {
  return NAV_GROUPS.filter(
    (group) => area === "home" || GROUP_SECTION[group] === "all" || GROUP_SECTION[group] === area,
  );
}

export function isCurrentPath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
