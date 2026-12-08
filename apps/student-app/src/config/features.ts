/**
 * Switches for built modules. An off module's tab, tiles, notifications and routes are hidden.
 * Fees and Puzzle are shown (asked for in the student app UI; the screens use mock data only).
 * Sports is off.
 */
export const FEATURES = { fees: true, puzzle: true, sports: false } as const;

export type Feature = keyof typeof FEATURES;

const ROUTE_FEATURE: Record<string, Feature> = {
  '/fees': 'fees',
  '/puzzle': 'puzzle',
  '/sports': 'sports',
};

/** False for a route of a module that is switched off (e.g. a notification's target). */
export function isRouteEnabled(route: string): boolean {
  const feature = ROUTE_FEATURE[route];
  return feature === undefined || FEATURES[feature];
}
