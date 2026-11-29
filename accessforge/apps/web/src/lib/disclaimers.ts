// Wording from docs/PRODUCT_REQUIREMENTS.md §9. Keep in sync.
export const DISCLAIMERS: readonly string[] = [
  "Barrier data comes from community reports and other sources and may be incomplete or wrong. It is not an official inspection.",
  "Recommendations are model estimates to support planning. They are not engineering, legal, or ADA compliance determinations.",
  "AccessForge does not provide routes and cannot tell you whether a path is safe.",
];

// Neighborhood (Community) pages: incidents, lost and found, updates, alerts and account.
export const COMMUNITY_DISCLAIMERS: readonly string[] = [
  "Incidents come from neighbors and local news. They may be incomplete, out of date or wrong.",
  "This site does not call for help. In an emergency, call 911.",
  "Alerts by email, SMS and chat can arrive late or not at all. Do not rely on them for safety.",
];

// The home page covers both apps, so it carries both sides' key notes.
export const HOME_DISCLAIMERS: readonly string[] = [...DISCLAIMERS, COMMUNITY_DISCLAIMERS[1]!];

export const SECTION_TAGLINE = {
  home: "Neighborhood alerts and sidewalk repair planning. A research pilot, not an emergency or inspection service.",
  community: "Neighborhood alerts from neighbors and local news. Not an emergency service.",
  routes: "Fremont pilot. Results are modeled estimates, not official inspections.",
} as const;
