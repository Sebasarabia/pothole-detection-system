const expo = require('eslint-config-expo/flat');
const { defineConfig, globalIgnores } = require('eslint/config');

const jestGlobals = ['jest', 'describe', 'it', 'test', 'expect', 'beforeEach'];

module.exports = defineConfig([
  globalIgnores(['android/', 'ios/', 'dist/', '.expo/']),
  expo,
  {
    files: ['__tests__/**', 'jest.setup.js'],
    languageOptions: {
      globals: Object.fromEntries(jestGlobals.map((name) => [name, 'readonly'])),
    },
  },
]);
