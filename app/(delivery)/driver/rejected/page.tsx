"use client";
import { motion } from "framer-motion";
import { XCircle, LogOut, PhoneCall } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { useRouter } from "next/navigation";

export default function DriverRejectedPage() {
  const { logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col font-sans relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-red-500 rounded-full blur-[150px] opacity-20 pointer-events-none" />
      
      <div className="flex-1 flex flex-col justify-center px-6 py-12 relative z-10 max-w-md mx-auto w-full text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 bg-zinc-800 rounded-full mx-auto flex items-center justify-center mb-8 border-4 border-red-500/30"
        >
          <XCircle size={40} className="text-red-500" />
        </motion.div>
        
        <motion.h1 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-3xl font-black text-white mb-4"
        >
          Application Rejected
        </motion.h1>
        
        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-zinc-400 mb-10 leading-relaxed"
        >
          Unfortunately, your application has not been approved at this time. Please contact our administration team for further details.
        </motion.p>
        
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col gap-4"
        >
          <a 
            href="tel:+919876543210"
            className="w-full h-14 bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-white font-bold rounded-2xl transition-colors flex items-center justify-center gap-2"
          >
            <PhoneCall size={20} />
            Contact Admin
          </a>
          
          <button 
            onClick={handleLogout}
            className="w-full h-14 bg-red-500/20 hover:bg-red-500/30 text-red-500 font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <LogOut size={20} />
            Logout
          </button>
        </motion.div>
      </div>
    </div>
  );
}
