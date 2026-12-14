import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // design-sync.mjs belongs to the design-tokens part and the admin kit's files to the kit and the modules: each is
  // updated by installing a newer version of its template, never edited here.
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'next-env.d.ts', 'src/design-system/design-tokens/design-sync.mjs']),
]);
