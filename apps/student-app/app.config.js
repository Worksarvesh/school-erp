// app.json plus a release check (security hardening L4): preview and production builds need an
// https EXPO_PUBLIC_API_URL; there is no http:// fallback outside development.
const { requireReleaseUrls } = require('../../packages/config/release-env.cjs');

module.exports = ({ config }) => {
  requireReleaseUrls(process.env, ['EXPO_PUBLIC_API_URL']);
  return config;
};
