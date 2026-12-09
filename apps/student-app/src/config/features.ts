/**
 * Modules that are built but out of V1 scope (fees is out of V1.2; puzzle and sports are not V1
 * modules; community is group messaging, and communication is out of V1 for everyone; assignments
 * are homework submissions, while V1 homework is completion only; career guidance has no V1
 * module). Off by default: their tab, tiles, cards, notifications and routes are hidden. Turn one
 * on only when its scope is approved. Fees, puzzle, community and assignments are on for V1 testing
 * at the user's request (2026-12-09, docs/decisions.md); their screens still use mock data.
 */
export const FEATURES = {
  fees: true,
  puzzle: true,
  sports: false,
  community: true,
  assignments: true,
  career: false,
} as const;

export type Feature = keyof typeof FEATURES;

const ROUTE_FEATURE: Record<string, Feature> = {
  '/fees': 'fees',
  '/puzzle': 'puzzle',
  '/sports': 'sports',
  '/messages': 'community',
  '/community': 'community',
  '/assignments': 'assignments',
};

/** False for a route (or a screen under it) of a module that is switched off, e.g. a notification's target. */
export function isRouteEnabled(route: string): boolean {
  const feature = ROUTE_FEATURE[`/${route.split(/[/?]/)[1] ?? ''}`];
  return feature === undefined || FEATURES[feature];
}
