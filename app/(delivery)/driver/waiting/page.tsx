"use client";
import { motion } from "framer-motion";
import { Clock, RefreshCcw, LogOut } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import React, { useState } from "react";

export default function DriverWaitingPage() {
  const { logout, user_id, login, email, role, name, phone, driverCode } = useAuthStore();
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Poll for approval status automatically
  React.useEffect(() => {
    if (!user_id) return;
    
    const interval = setInterval(async () => {
      const { data, error } = await supabase
        .from("drivers")
        .select("approval_status")
        .eq("id", user_id)
        .single();
        
      if (!error && data && data.approval_status === "Approved") {
        login(user_id as string, email as string, role, {
          name, phone, driverCode, isOnboarded: true, approvalStatus: "Approved"
        });
        toast.success("You have been approved!");
        router.push("/driver");
      } else if (!error && data && data.approval_status === "Rejected") {
        login(user_id as string, email as string, role, {
          name, phone, driverCode, isOnboarded: true, approvalStatus: "Rejected"
        });
        router.push("/driver/rejected");
      }
    }, 3000);
    
    return () => clearInterval(interval);
  }, [user_id, email, role, name, phone, driverCode, login, router]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const { data, error } = await supabase
        .from("drivers")
        .select("approval_status")
        .eq("id", user_id)
        .single();
      
      if (error) throw error;
      
      if (data) {
        // Update store with new status
        login(user_id as string, email as string, role, {
          name,
          phone,
          driverCode,
          isOnboarded: true,
          approvalStatus: data.approval_status
        });
        
        if (data.approval_status === "Approved") {
          toast.success("You have been approved!");
          router.push("/driver");
        } else if (data.approval_status === "Rejected") {
          router.push("/driver/rejected");
        } else {
          toast("Still pending approval.");
        }
      }
    } catch (e: any) {
      toast.error("Failed to check status.");
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col font-sans relative overflow-hidden">
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-brand rounded-full blur-[150px] opacity-20 pointer-events-none" />
      
      <div className="flex-1 flex flex-col justify-center px-6 py-12 relative z-10 max-w-md mx-auto w-full text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 bg-zinc-800 rounded-full mx-auto flex items-center justify-center mb-8 border-4 border-yellow-500/30"
        >
          <Clock size={40} className="text-yellow-400" />
        </motion.div>
        
        <motion.h1 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-3xl font-black text-white mb-4"
        >
          Registration Pending
        </motion.h1>
        
        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-zinc-400 mb-10 leading-relaxed"
        >
          Your application has been received and is currently under review by our administration team. You will be able to start taking orders once approved.
        </motion.p>
        
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col gap-4"
        >
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="w-full h-14 bg-brand hover:bg-brand/90 text-black font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            {isRefreshing ? <RefreshCcw className="animate-spin" size={20} /> : <RefreshCcw size={20} />}
            Check Status
          </button>
          
          <button 
            onClick={handleLogout}
            className="w-full h-14 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <LogOut size={20} />
            Logout
          </button>
        </motion.div>
      </div>
    </div>
  );
}
