"use client";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

/**
 * OAuth Callback Page
 * 
 * Landing page for Google OAuth redirects. Handles both:
 * - Implicit flow: tokens in URL hash (#access_token=...)
 * - PKCE flow: authorization code in query params (?code=...)
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState("Signing you in...");
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const hash = window.location.hash;
        const searchParams = new URLSearchParams(window.location.search);
        const code = searchParams.get("code");
        const errorParam = searchParams.get("error") || new URLSearchParams(hash.substring(1)).get("error");
        const errorDesc = searchParams.get("error_description") || new URLSearchParams(hash.substring(1)).get("error_description");

        console.log("[Auth Callback] Processing...", { hasHash: !!hash, hasCode: !!code, error: errorParam });

        // Handle OAuth errors
        if (errorParam) {
          console.error("[Auth Callback] OAuth error:", errorParam, errorDesc);
          setStatus(errorDesc || "Authentication failed");
          setHasError(true);
          setTimeout(() => router.replace("/login"), 3000);
          return;
        }

        // PKCE flow: exchange authorization code for session
        if (code) {
          console.log("[Auth Callback] Exchanging code for session...");
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            console.error("[Auth Callback] Code exchange failed:", error.message);
            setStatus("Failed to complete sign-in: " + error.message);
            setHasError(true);
            setTimeout(() => router.replace("/login"), 3000);
            return;
          }
          console.log("[Auth Callback] Code exchange successful!", data.session?.user?.email);
          // Session is now set. AuthProvider's onAuthStateChange will sync to Zustand and route.
          return;
        }

        // Implicit flow: tokens in hash fragment
        if (hash && hash.includes("access_token")) {
          console.log("[Auth Callback] Implicit flow detected, waiting for Supabase to parse hash...");
          // Supabase client auto-detects hash with detectSessionInUrl: true
          // Wait a moment for it to process
          await new Promise(resolve => setTimeout(resolve, 1500));
          
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            console.log("[Auth Callback] Session established from hash!", session.user.email);
            return; // AuthProvider will handle routing
          }

          // Manual fallback: try to set session from hash params
          const hashParams = new URLSearchParams(hash.substring(1));
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");
          if (accessToken && refreshToken) {
            console.log("[Auth Callback] Manually setting session from hash params...");
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (!error) {
              console.log("[Auth Callback] Manual session set successful!");
              return;
            }
            console.error("[Auth Callback] Manual session set failed:", error.message);
          }
        }

        // No code or hash found — wait and check for a session (maybe already processed)
        console.log("[Auth Callback] No tokens found yet, waiting...");
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log("[Auth Callback] Session found after wait!", session.user.email);
          return; // AuthProvider will handle routing
        }

        // No session found at all
        console.log("[Auth Callback] No session found, redirecting to login");
        setStatus("Unable to complete sign-in. Redirecting...");
        setHasError(true);
        setTimeout(() => router.replace("/login"), 2000);

      } catch (error: any) {
        console.error("[Auth Callback] Unexpected error:", error);
        setStatus("Something went wrong: " + (error.message || "Unknown error"));
        setHasError(true);
        setTimeout(() => router.replace("/login"), 3000);
      }
    };

    handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-zinc-900 text-[#CCFF00] rounded-2xl flex items-center justify-center shadow-lg">
          <span className="text-3xl font-black">A</span>
        </div>
        {!hasError && <Loader2 className="animate-spin text-zinc-500" size={28} />}
        <p className={`font-semibold text-sm ${hasError ? 'text-red-500' : 'text-zinc-600'}`}>{status}</p>
      </div>
    </div>
  );
}
