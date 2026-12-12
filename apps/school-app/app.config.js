// app.json plus a release check (security hardening L4): preview and production builds need an
// https EXPO_PUBLIC_STAFF_WEB_URL; there is no http:// fallback outside development.
// Release builds also drop usesCleartextTraffic (kept in app.json for http://localhost in
// development only), so the Play Store build never allows plain-http traffic.
const { isReleaseBuild, requireReleaseUrls } = require('../../packages/config/release-env.cjs');

module.exports = ({ config }) => {
  requireReleaseUrls(process.env, ['EXPO_PUBLIC_STAFF_WEB_URL']);
  if (!isReleaseBuild(process.env)) return config;
  const plugins = (config.plugins ?? []).map((plugin) =>
    Array.isArray(plugin) && plugin[0] === 'expo-build-properties'
      ? [
          plugin[0],
          { ...plugin[1], android: { ...plugin[1]?.android, usesCleartextTraffic: false } },
        ]
      : plugin,
  );
  return { ...config, plugins };
};
