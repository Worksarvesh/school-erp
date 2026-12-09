'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { requireReleaseUrls } = require('./release-env.cjs');

const NAME = 'EXPO_PUBLIC_API_URL';
const check = (env) => () => requireReleaseUrls(env, [NAME]);

test('development builds may use the local http fallbacks', () => {
  assert.doesNotThrow(check({}));
  assert.doesNotThrow(check({ NODE_ENV: 'development', EAS_BUILD_PROFILE: 'development' }));
});

test('a preview or production build without the URL is refused', () => {
  assert.throws(check({ EAS_BUILD_PROFILE: 'production' }), /EXPO_PUBLIC_API_URL is not set/);
  assert.throws(check({ EAS_BUILD_PROFILE: 'preview' }), /is not set/);
  assert.throws(check({ NODE_ENV: 'production' }), /is not set/);
});

test('a release build with an http:// or malformed URL is refused', () => {
  const env = { EAS_BUILD_PROFILE: 'production' };
  assert.throws(check({ ...env, [NAME]: 'http://api.example.in' }), /must be an https/);
  assert.throws(check({ ...env, [NAME]: 'api.example.in' }), /is not a URL/);
});

test('a release build with an https URL passes', () => {
  assert.doesNotThrow(check({ EAS_BUILD_PROFILE: 'production', [NAME]: 'https://api.example.in' }));
});
