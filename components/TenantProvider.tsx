"use client";
import { useEffect, useRef } from "react";
import { useTenantStore, type TenantProfile } from "@/lib/tenant-store";

interface TenantProviderProps {
  initialProfile: TenantProfile | null;
  children: React.ReactNode;
}

export function TenantProvider({ initialProfile, children }: TenantProviderProps) {
  // Use a ref to ensure we only initialize the store once
  const initialized = useRef(false);

  // Initialize store immediately (during render) to prevent layout shift
  if (!initialized.current && initialProfile) {
    useTenantStore.getState().setTenantProfile(initialProfile);
    initialized.current = true;
  }

  // Effect for updating CSS variables dynamically on the client 
  // (though ideally, the server injects them on the <html> tag in layout.tsx)
  useEffect(() => {
    if (initialProfile) {
      document.documentElement.style.setProperty('--theme-color', initialProfile.theme_color);
      // Generate a hover state (slightly darker/lighter) or just use opacity
      document.documentElement.style.setProperty('--theme-font', initialProfile.font_family);
      document.title = initialProfile.name;
    }
  }, [initialProfile]);

  return <>{children}</>;
}
