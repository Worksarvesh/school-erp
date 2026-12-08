/**
 * Modules that are built but out of V1 scope (fees is out of V1.2; puzzle and sports are not V1
 * modules). Off by default: their tab, tiles, notifications and routes are hidden. Turn one on
 * only when its scope is approved.
 */
export const FEATURES = { fees: false, puzzle: false, sports: false } as const;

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
