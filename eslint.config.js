// @ts-check
import js from '@eslint/js';
import eslintPluginAstro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: ['dist/**', '.astro/**', 'node_modules/**', 'references/**', 'docs/**', 'apps-script/*.gs'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...eslintPluginAstro.configs.recommended,
  {
    // The code is mixed: components and client scripts (browser), and config and tests (Node).
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
];
