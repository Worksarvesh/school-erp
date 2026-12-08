/** Jest (jest-expo) for the student app: language store and screen render tests. */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/src/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Sources import "./x.js" for files that are x.ts / x.tsx (see metro.config.js).
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  // pnpm keeps packages under node_modules/.pnpm/<name>/node_modules/<name>: let the optional
  // ".pnpm/..." prefix through so React Native and Expo packages are still transformed.
  transformIgnorePatterns: [
    'node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|lucide-react-native|react-native-svg|intl-pluralrules))',
  ],
};
