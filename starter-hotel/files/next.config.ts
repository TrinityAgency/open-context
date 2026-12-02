import type { NextConfig } from 'next';
import json from './src/content/hotel.context.json';
import { assertNoAmounts, HOTEL } from './src/content/hotel';
import { ALLOWED_AMOUNTS } from './src/content/allowed-amounts';
import { TEXT } from './src/content/text';

// Reading the context here checks it before Next does anything else: a fault stops `pnpm dev` and `pnpm build` at
// once, naming src/content/hotel.context.json and every faulty path. An amount in the context's texts or in TEXT stops
// them too, as it fails `pnpm test` (H2): a platform that builds the site without the tests refuses a price as well.
assertNoAmounts(json, TEXT, ALLOWED_AMOUNTS);
const DEFAULT_LANGUAGE = HOTEL.languages.default;

const config: NextConfig = {
  // A self-contained server in .next/standalone, which the release copies to the server.
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  // Every page lives below its language (src/app/[lang]/), so there is no layout above them for a not-found page:
  // src/app/global-not-found.tsx draws it for every address the site does not have, in the address's language.
  experimental: { globalNotFound: true },
  // `/` sends a visitor to the default language. Temporary (307), so a browser never caches one language for `/`:
  // the default may change, and a visitor picks another language with the switcher, never by `/`.
  async redirects() {
    return [{ source: '/', destination: `/${DEFAULT_LANGUAGE}`, permanent: false }];
  },
};

export default config;
