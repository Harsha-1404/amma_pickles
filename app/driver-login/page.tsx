"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Bike } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/auth-store";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export default function DriverLoginView() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [driverCode, setDriverCode] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverCode) {
      toast.error("Please enter your Driver Code.");
      return;
    }

    setIsAuthenticating(true);

    try {
      const { data: driver, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('driver_code', driverCode.toUpperCase())
        .single();

      if (error || !driver) {
        throw new Error("Invalid Driver Code");
      }

      // Login successful, setup a session
      // Since they don't have a Supabase Auth UUID, we use the driver ID as the user ID for our local store
      login(driver.id, driver.email || 'driver@${tenantProfile?.slug || "store"}.com', 'delivery', { 
        name: driver.name,
        phone: driver.phone,
        driverCode: driver.driver_code,
        approvalStatus: driver.approval_status,
        isOnboarded: true
      });
      
      toast.success(`Welcome back, ${driver.name}!`);
      router.push('/driver');
      
    } catch (error: any) {
      toast.error("Invalid Driver Code. Please try again.");
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center font-sans p-6 relative overflow-hidden">
      
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] right-[-20%] w-64 h-64 bg-brand rounded-full blur-[100px] opacity-20"></div>
      
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="w-full max-w-sm bg-zinc-800/80 backdrop-blur-xl border border-zinc-700 p-8 rounded-[2.5rem] shadow-2xl relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-brand rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Bike size={32} className="text-black" />
          </div>
          <h1 className="text-2xl font-black text-white">Driver Login</h1>
          <p className="text-sm text-zinc-400 mt-1">Enter your Driver Code to continue</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          
          <div>
            <input 
              type="text" 
              value={driverCode}
              onChange={(e) => setDriverCode(e.target.value)}
              placeholder="e.g. DRV-1234" 
              className="w-full bg-zinc-900 border border-zinc-700 rounded-2xl py-4 px-4 text-white text-center text-lg uppercase outline-none focus:border-brand transition-colors font-black tracking-widest placeholder:font-medium placeholder:tracking-normal placeholder:normal-case"
            />
          </div>

          <button 
            type="submit"
            disabled={isAuthenticating}
            className="w-full bg-brand text-black font-black rounded-2xl py-4 flex items-center justify-center hover:bg-brand/90 active:scale-95 transition-all shadow-md disabled:opacity-80 disabled:active:scale-100 mt-4"
          >
            {isAuthenticating ? <Loader2 size={20} className="animate-spin" /> : "Sign In"}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-zinc-500 font-medium">
            New driver?{" "}
            <Link href="/driver-registration" className="text-brand font-bold hover:underline">
              Apply Now
            </Link>
          </p>
        </div>

      </motion.div>
    </div>
  );
}
