"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu as MenuIcon, Bell, User, X, Home, ShoppingBag, Info, Phone, LogOut, ChevronRight, PackageOpen, Ticket } from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { useLiveNotifications } from "@/hooks/useRealtime";
import { markNotificationRead } from "@/lib/db";
import { toast } from "sonner";

export default function CustomerHeader() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  const router = useRouter();
  const pathname = usePathname();
  const { role, phone, logout } = useAuthStore();
  
  const { notifications, loading } = useLiveNotifications();

  const handleLogout = () => {
    logout();
    router.push("/login");
    setIsDrawerOpen(false);
    toast.success("Logged out successfully");
  };

  const handleProfileClick = () => {
    if (!role) {
      router.push("/login");
    } else {
      router.push("/profile");
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const openNotifications = async () => {
    setIsNotificationsOpen(true);
    // Mark all as read
    const unread = notifications.filter(n => !n.is_read);
    for (const notif of unread) {
      await markNotificationRead(notif.id).catch(console.error);
    }
  };

  const navLinks = [
    { name: "Home", href: "/products", icon: <Home size={20} /> },
    { name: "Coupons", href: "/coupons", icon: <Ticket size={20} /> },
    { name: "My Orders", href: "/profile", icon: <ShoppingBag size={20} /> },
    { name: "My Profile", href: "/profile", icon: <User size={20} /> },
    { name: "About Us", href: "/about", icon: <Info size={20} /> },
    { name: "Contact Us", href: "/contact", icon: <Phone size={20} /> },
  ];

  return (
    <>
      <header className="px-6 pt-12 pb-4 flex justify-between items-center sticky top-0 z-40 bg-[#F2F1E8]/70 backdrop-blur-xl border-b border-white/50 shadow-sm transition-all print:hidden">
        <button 
          onClick={() => setIsDrawerOpen(true)}
          className="w-12 h-12 rounded-full bg-white/80 backdrop-blur-md border border-white flex items-center justify-center shadow-sm active:scale-95 transition-all hover:bg-white"
        >
          <MenuIcon size={24} className="text-zinc-800" />
        </button>
        
        <div className="flex gap-4">
          <button 
            onClick={openNotifications}
            className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm relative active:scale-95 transition-transform"
          >
            <Bell size={20} className="text-zinc-600" />
            {unreadCount > 0 && (
              <div className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#F2F1E8]">
                {unreadCount}
              </div>
            )}
          </button>
          
          <button 
            onClick={handleProfileClick}
            className="w-12 h-12 rounded-full bg-orange-200 overflow-hidden border-2 border-white shadow-sm flex items-center justify-center active:scale-95 transition-transform"
          >
            <User size={24} className="text-orange-600" />
          </button>
        </div>
      </header>

      {/* Side Drawer Overlay */}
      <AnimatePresence>
        {isDrawerOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
            />
            
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 left-0 w-72 bg-white shadow-2xl z-[110] flex flex-col"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-[#F2F1E8]/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center font-black text-xl">
                    <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" />
                  </div>
                  <span className="font-black text-lg text-zinc-900 tracking-tight">{tenantProfile?.name || "Store"}</span>
                </div>
                <button 
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-8 h-8 flex items-center justify-center bg-white rounded-full text-zinc-400 hover:text-zinc-800 transition-colors shadow-sm"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
                {navLinks.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => setIsDrawerOpen(false)}
                    className="flex items-center gap-4 px-4 py-3.5 rounded-2xl text-zinc-700 font-semibold hover:bg-zinc-50 active:bg-zinc-100 transition-colors group"
                  >
                    <div className="text-zinc-400 group-hover:text-zinc-800 transition-colors">
                      {link.icon}
                    </div>
                    {link.name}
                    <ChevronRight size={16} className="ml-auto text-zinc-300 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                  </Link>
                ))}
              </div>

              {role && (
                <div className="p-4 border-t border-zinc-100">
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-4 px-4 py-3.5 rounded-2xl w-full text-red-500 font-bold hover:bg-red-50 active:bg-red-100 transition-colors transition-all active:scale-95"
                  >
                    <LogOut size={20} />
                    Logout
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Notifications Slide-over Panel */}
      <AnimatePresence>
        {isNotificationsOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNotificationsOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
            />
            
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 right-0 w-80 sm:w-96 bg-white shadow-2xl z-[110] flex flex-col"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h2 className="text-xl font-black text-zinc-900 flex items-center gap-2">
                  <Bell size={20} /> Notifications
                </h2>
                <button 
                  onClick={() => setIsNotificationsOpen(false)}
                  className="w-8 h-8 flex items-center justify-center bg-zinc-100 rounded-full text-zinc-500 hover:text-zinc-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-50">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-zinc-400 gap-3">
                    <Bell size={48} className="opacity-20" />
                    <p className="font-medium">No notifications yet.</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id}
                      className={`p-4 rounded-2xl bg-white shadow-sm border ${!notif.is_read ? 'border-orange-200 bg-orange-50/30' : 'border-zinc-100'} transition-colors`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className="font-bold text-zinc-900 text-sm leading-tight">{notif.title}</h4>
                        <span className="text-[10px] font-bold text-zinc-400 whitespace-nowrap">
                          {new Date(notif.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 font-medium leading-relaxed">{notif.description}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
