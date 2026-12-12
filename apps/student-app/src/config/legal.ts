/**
 * Public legal pages (Google Play: privacy policy, terms, account deletion). They are static files
 * in apps/student-app/public, served by the Student App web site (Render static site).
 * EXPO_PUBLIC_LEGAL_URL overrides the site, e.g. when the pages move to the company domain.
 */
const BASE = (
  process.env.EXPO_PUBLIC_LEGAL_URL || 'https://school-erp-student-web.onrender.com'
).replace(/\/$/, '');

export const LEGAL_URLS = {
  privacy: `${BASE}/privacy-policy.html`,
  terms: `${BASE}/terms.html`,
  deleteAccount: `${BASE}/delete-account.html`,
} as const;
