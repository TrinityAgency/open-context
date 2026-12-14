import type { MetadataRoute } from 'next';

// An admin is for the people who run it: no crawler needs to read it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
