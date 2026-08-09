import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import AuthProvider from "@/components/AuthProvider";
import { TenantProvider } from "@/components/TenantProvider";
import { getTenantProfile } from "@/lib/tenant-server";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Food Delivery App",
  description: "Order your favorite food with fast and convenient delivery.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let tenantSlug = process.env.NEXT_PUBLIC_TENANT_SLUG || 'amma-pickles';
  
  if (process.env.ANDROID_BUILD !== 'true') {
    try {
      const headersList = await headers();
      const headerSlug = headersList.get('x-tenant-slug');
      if (headerSlug) {
        tenantSlug = headerSlug;
      }
    } catch (e) {
      // Ignore during static export
    }
  }
  
  // Fetch tenant configuration (cached via Next.js ideally, but for now direct hit to Supabase)
  const tenantProfile = await getTenantProfile(tenantSlug);

  // Fallback defaults if tenant is not found (or during setup)
  const themeColor = tenantProfile?.theme_color || 'var(--color-brand)';
  const themeFont = tenantProfile?.font_family || 'Inter';

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      style={{
        '--theme-color': themeColor,
        '--theme-font': themeFont
      } as React.CSSProperties}
    >
      <body className="min-h-full bg-zinc-200 flex justify-center">
        <TenantProvider initialProfile={tenantProfile}>
          <div className="w-full max-w-[2000px] mx-auto min-h-screen bg-[#F2F1E8] shadow-2xl relative overflow-x-hidden">
            <AuthProvider>
              {children}
            </AuthProvider>
            <Toaster position="top-center" richColors />
          </div>
        </TenantProvider>
      </body>
    </html>
  );
}
