"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore, Role } from "@/lib/auth-store";
import { useTenantStore } from "@/lib/tenant-store";

import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { role, user_id, isOnboarded, approvalStatus, _hasHydrated, login, email, logout } = useAuthStore();

  const [isMounted, setIsMounted] = useState(false);
  const [isAuthInitialized, setIsAuthInitialized] = useState(false);
  const [initialSessionChecked, setInitialSessionChecked] = useState(false);
  const tenantProfile = useTenantStore((state) => state.profile);


  useEffect(() => {
    setIsMounted(true);
    
    // Check initial session to prevent premature redirects
    supabase.auth.getSession().then(() => {
      setIsAuthInitialized(true);
      // Mark initial session check as done AFTER a short delay to let
      // onAuthStateChange fire and process any session from the URL hash
      setTimeout(() => setInitialSessionChecked(true), 1000);
    });
    
    // Handle App URL Open (Deep Linking) for Capacitor Google Sign In
    if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.()) {
      const processDeepLink = (urlStr: string) => {
        try {
          const url = new URL(urlStr);
          // Close the in-app browser since authentication finished
          Browser.close().catch(() => {});
          
          if (url.hash) {
            // Force hashchange so Supabase detects the session token
            window.location.href = '/' + url.hash;
          } else {
            router.push(url.pathname + url.search);
          }
        } catch (e) {
          console.error("Deep link error:", e);
        }
      };

      // Handle if app was completely restarted by the deep link
      CapacitorApp.getLaunchUrl().then((launchUrl) => {
        if (launchUrl && launchUrl.url) {
          processDeepLink(launchUrl.url);
        }
      });

      // Handle if app was running in the background
      CapacitorApp.addListener('appUrlOpen', (event) => {
        processDeepLink(event.url);
      });
    }
  }, [router]);

  // Sync Supabase Auth with Zustand
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          const user = session.user;
          const email = user.email!;
          
          try {
            // Check if user exists in our custom users table using the unique ID
            const { data: dbUser, error: userError } = await supabase
              .from('users')
              .select('*')
              .eq('id', user.id)
              .single();

            if (userError && userError.code !== 'PGRST116') {
              throw userError;
            }

            let activeRole: Role = "customer";
            
            if (!dbUser) {
              // Create new user record
              const { error: insertError } = await supabase.from('users').insert({
                id: user.id,
                email: email,
                role: 'customer',
                name: user.user_metadata?.full_name || ''
              });
              if (insertError && insertError.code !== '23505') {
                console.error("Failed to insert user:", JSON.stringify(insertError, Object.getOwnPropertyNames(insertError)));
                throw insertError;
              }
            } else {
              activeRole = dbUser.role as Role || 'customer';
            }

            // Ensure mapped to current tenant
            if (tenantProfile) {
              const { error: tenantError } = await supabase.from('tenant_users').insert({
                user_id: user.id,
                business_id: tenantProfile.id,
                role: activeRole
              });
              
              if (tenantError && tenantError.code !== '23505') { // ignore duplicate unique violation
                console.warn("Failed to map user to tenant:", tenantError.message);
              }
            }

            // Sync with local Zustand store
            login(user.id, email, activeRole, {
              name: dbUser?.name || user.user_metadata?.full_name,
              phone: dbUser?.phone,
              address: dbUser?.address,
              latitude: dbUser?.latitude,
              longitude: dbUser?.longitude,
              isOnboarded: dbUser?.profile_completed === true
            });
          } catch (error: any) {
            console.error("[Supabase Auth Sync Error]", error?.message || JSON.stringify(error, Object.getOwnPropertyNames(error)));
          }
        } else if (event === 'SIGNED_OUT') {
          // Only clear local state on explicit sign-out events.
          // Don't logout during INITIAL_SESSION with no session — the user might be
          // a driver (no Supabase session) or tokens might still be loading from the URL hash.
          const state = useAuthStore.getState();
          if (state.user_id && state.role !== 'delivery') {
            console.log("Supabase signed out, clearing local store.");
            logout();
          }
        } else if (!session && event === 'INITIAL_SESSION') {
          // Initial load with no session: only logout if the initial session check
          // is fully complete (to avoid race with OAuth hash parsing)
          setTimeout(() => {
            supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
              if (!currentSession) {
                const state = useAuthStore.getState();
                if (state.user_id && state.role !== 'delivery') {
                  console.log("No Supabase session after initial check, clearing local store.");
                  state.logout();
                }
              }
            });
          }, 2000);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [login]);


  useEffect(() => {
    if (!isMounted || !_hasHydrated || !isAuthInitialized) return;

    // Normalize pathname to strip trailing slash (since trailingSlash: true is used for Capacitor)
    const normalizedPath = pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;

    const isAuthRoute = normalizedPath === "/login" || normalizedPath === "/driver-login" || normalizedPath === "/driver-registration" || normalizedPath === "/auth/callback";
    const isSplashRoute = normalizedPath === "/";
    const isAdminRoute = normalizedPath.startsWith("/admin");
    const isDriverRoute = normalizedPath.startsWith("/driver");

    // Let the splash screen render and handle its own redirection after animation
    if (isSplashRoute) return;

    const isAuthenticated = !!(role && user_id);

    console.log("[AUTH DEBUG]", {
      currentUser: email || "Guest",
      currentRole: role || "None",
      isAuthenticated: isAuthenticated,
      isOnboarded: isOnboarded,
      pathname
    });

    // Unauthenticated User
    if (!role || !user_id) {
      if (!isAuthRoute) {
        router.push("/login");
      }
      return;
    }

    // Sanitize role from potential local storage corruption
    const activeRole = typeof role === 'string' ? role.toLowerCase() : role;
    
    // Role-based Protection & Auto-Redirection
    const isOnboardingRoute = normalizedPath === "/onboarding";
    
    if (activeRole === "admin") {
      if (!isAdminRoute) router.push("/admin");
    } else if (activeRole === "delivery") {
      const isDriverRegistrationRoute = normalizedPath === "/driver-registration";
      const isWaitingRoute = normalizedPath === "/driver/waiting";
      const isRejectedRoute = normalizedPath === "/driver/rejected";
      
      if (!isOnboarded) {
        if (!isDriverRegistrationRoute) router.push("/driver-registration");
      } else {
        if (approvalStatus === 'Pending Approval' || approvalStatus === 'Pending') {
          if (!isWaitingRoute) router.push("/driver/waiting");
        } else if (approvalStatus === 'Rejected') {
          if (!isRejectedRoute) router.push("/driver/rejected");
        } else {
          // Approved
          if (isAdminRoute || isAuthRoute || isOnboardingRoute || isSplashRoute || isDriverRegistrationRoute || isWaitingRoute || isRejectedRoute) {
            router.push("/driver");
          }
        }
      }
    } else if (activeRole === "customer") {
      if (!isOnboarded) {
        if (!isOnboardingRoute) router.push("/onboarding");
      } else {
        if (isAdminRoute || isDriverRoute || isAuthRoute || isOnboardingRoute) {
          router.push("/products");
        }
      }
    }
  }, [pathname, role, user_id, isOnboarded, isMounted, _hasHydrated, email, router, isAuthInitialized]);

  // Prevent flash of unprotected content or wrong hydration
  if (!isMounted || !_hasHydrated || !isAuthInitialized) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-zinc-400" size={32} />
          <p className="text-zinc-500 font-medium">Verifying access...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
