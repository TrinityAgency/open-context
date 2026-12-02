import { NextResponse, type NextRequest } from 'next/server';

/** The request header that carries the requested path to src/app/global-not-found.tsx. */
export const PATH_HEADER = 'x-site-path';

/**
 * Hands every page request's path to the not-found page, which draws itself in the language the path names
 * (/de/… in German, any other first segment in the default language): Next draws that page outside every layout and
 * gives it no address of its own. Nothing is stored, rewritten or redirected.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

// Pages only: not Next's own files, nor a file with an extension (a photo, the sitemap, robots.txt).
export const config = { matcher: ['/((?!_next/|.*\\.[^/]+$).*)'] };
