import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets
     */
    '/((?!api|_next/static|_next/image|favicon.ico|images|.*\\..*).*)',
  ],
};

export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = req.headers.get('host') || '';
  
  // 1. Path-based routing: Check if URL starts with /b/[slug]
  // Example: platform.com/b/amma-pickles/pickles
  const pathParts = url.pathname.split('/');
  if (pathParts[1] === 'b' && pathParts[2]) {
    const slug = pathParts[2];
    
    // We rewrite the URL to remove /b/[slug] so the app router works natively
    // E.g., /b/amma-pickles/pickles -> /pickles
    const newPath = '/' + pathParts.slice(3).join('/');
    const rewriteUrl = new URL(newPath || '/', req.url);
    
    // Pass the slug down via headers
    const response = NextResponse.rewrite(rewriteUrl);
    response.headers.set('x-tenant-slug', slug);
    return response;
  }

  // 2. Subdomain routing: Check if it's a subdomain (e.g., amma-pickles.platform.com)
  // We ignore localhost, 127.0.0.1, and the root domain if provided
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'localhost:3000';
  
  if (
    hostname !== rootDomain && 
    !hostname.startsWith('localhost') && 
    !hostname.startsWith('127.0.0.1')
  ) {
    // Extract subdomain (e.g., amma-pickles.platform.com -> amma-pickles)
    const slug = hostname.split('.')[0];
    
    // We pass the slug via headers, no rewrite needed since the path is already correct
    // E.g. amma-pickles.platform.com/pickles
    const response = NextResponse.next();
    response.headers.set('x-tenant-slug', slug);
    return response;
  }

  // 3. Fallback: No tenant specified (e.g., root domain visit)
  // In a real SaaS, this would render a marketing page or a "Store Not Found" page.
  // For local development ease, we'll default to the 'amma-pickles' slug if nothing is set.
  const response = NextResponse.next();
  response.headers.set('x-tenant-slug', 'amma-pickles');
  return response;
}
