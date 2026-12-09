// Release builds must point at https addresses (security hardening L4). Called from each app's
// app.config.js, which Expo evaluates for `eas build`, `expo export` and `expo prebuild`: a
// preview or production build without the URL, or with an http:// one, stops there.
'use strict';

const RELEASE_PROFILES = ['preview', 'production'];

/** True for an EAS preview/production profile, or any bundle built with NODE_ENV=production. */
function isReleaseBuild(env) {
  return RELEASE_PROFILES.includes(env.EAS_BUILD_PROFILE) || env.NODE_ENV === 'production';
}

/** Throws when a release build lacks one of `names` or has a non-https value for it. */
function requireReleaseUrls(env, names) {
  if (!isReleaseBuild(env)) return;
  const problems = names.flatMap((name) => {
    const value = env[name];
    if (!value) return [`${name} is not set`];
    let url;
    try {
      url = new URL(value);
    } catch {
      return [`${name} is not a URL`];
    }
    return url.protocol === 'https:' ? [] : [`${name} must be an https:// address`];
  });
  if (problems.length > 0) {
    throw new Error(`Release build refused: ${problems.join('; ')}.`);
  }
}

module.exports = { isReleaseBuild, requireReleaseUrls };
