const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // .expo/ holds generated files (typed routes)
    ignores: ['dist/*', '.expo/*'],
  },
  {
    rules: {
      'react/display-name': 'off',
    },
  },
  {
    // TypeScript already checks these imports; the import plugin can't follow packages that
    // re-export platform files (expo-splash-screen) and reports false errors
    files: ['**/*.{ts,tsx}'],
    rules: {
      'import/namespace': 'off',
    },
  },
  {
    // Config files run in Node
    files: ['*.config.js'],
    languageOptions: {
      globals: { __dirname: 'readonly', require: 'readonly', module: 'writable' },
    },
  },
  {
    settings: {
      'import/resolver': {
        typescript: true,
        node: true,
      },
    },
  },
]);
