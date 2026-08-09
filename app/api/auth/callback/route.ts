import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Server-side OAuth callback handler
 * 
 * When Supabase uses PKCE flow, it redirects back with ?code=... in the query params.
 * This server route exchanges the code for a session and redirects to the client-side
 * callback page where the session is picked up by the Supabase client.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  // Handle errors from OAuth provider
  if (error) {
    console.error('[Auth Callback] OAuth error:', error, errorDescription);
    return NextResponse.redirect(new URL('/login', req.url));
  }

  // If we have a code, we need to exchange it for a session
  // But since we're using the client-side Supabase library for session management,
  // we redirect to the client-side callback page with the code
  if (code) {
    // Redirect to client-side callback page with code preserved
    const redirectUrl = new URL('/auth/callback', req.url);
    redirectUrl.searchParams.set('code', code);
    return NextResponse.redirect(redirectUrl);
  }

  // If there are hash fragments (implicit flow), they won't be visible server-side
  // Just render the client-side callback page
  return NextResponse.redirect(new URL('/auth/callback', req.url));
}
