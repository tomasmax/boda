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
    // El código es mixto: componentes y scripts de cliente (navegador) y configuración y tests (Node).
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
];
