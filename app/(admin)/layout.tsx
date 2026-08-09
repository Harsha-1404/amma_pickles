"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Bike, 
  Ticket, 
  Settings, 
  LogOut, 
  Menu,
  X
} from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";

const menuItems = [
  { name: "Dashboard", icon: <LayoutDashboard size={20} />, href: "/admin" },
  { name: "Orders", icon: <ShoppingCart size={20} />, href: "/admin/orders" },
  { name: "Products", icon: <Package size={20} />, href: "/admin/products" },
  { name: "Customers", icon: <Users size={20} />, href: "/admin/customers" },
  { name: "Delivery Partners", icon: <Bike size={20} />, href: "/admin/drivers" },
  { name: "Promotions & Campaigns", icon: <Ticket size={20} />, href: "/admin/coupons" },
  { name: "Settings", icon: <Settings size={20} />, href: "/admin/settings" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const tenantProfile = useTenantStore((s) => s.profile);
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.logout);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    // Break out of the mobile container constraints using fixed full screen wrapper
    <div className="fixed inset-0 z-[100] w-screen h-screen bg-zinc-50 flex overflow-hidden font-sans text-zinc-900 print:static print:h-auto print:w-auto print:overflow-visible">
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-zinc-200 print:hidden">
        <div className="h-16 flex items-center px-6 border-b border-zinc-200">
          <div className="w-8 h-8 bg-zinc-900 text-brand rounded-lg flex items-center justify-center font-black mr-3">
            A
          </div>
          <span className="font-black text-lg">{tenantProfile?.name || "Store"}</span>
        </div>
        
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium ${
                  isActive ? "text-white" : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="admin-sidebar-active"
                    className="absolute inset-0 bg-zinc-900 rounded-xl shadow-md"
                    initial={false}
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  {item.icon}
                  {item.name}
                </span>
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-zinc-200">
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-red-500 font-medium hover:bg-red-50 transition-colors transition-all active:scale-95"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Header & Content Wrapper */}
      <div className="flex-1 flex flex-col h-full overflow-hidden print:overflow-visible print:h-auto">
        
        {/* Mobile Header */}
        <header className="md:hidden h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-4 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-900 text-brand rounded-lg flex items-center justify-center font-black">
              A
            </div>
            <span className="font-black">{tenantProfile?.name || "Store"}</span>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 text-zinc-600 hover:bg-zinc-100 rounded-lg"
          >
            <Menu size={24} />
          </button>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-zinc-50/50 relative">
          {children}
        </main>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 z-[110] bg-black/50 backdrop-blur-sm"
            />
            <motion.aside 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="md:hidden fixed inset-y-0 left-0 z-[120] w-72 bg-white flex flex-col shadow-2xl"
            >
              <div className="h-16 flex items-center justify-between px-6 border-b border-zinc-200">
                <span className="font-black text-lg">Menu</span>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>
              
              <nav className="flex-1 py-4 px-4 space-y-2 overflow-y-auto">
                {menuItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link 
                      key={item.name} 
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors font-bold ${
                        isActive ? "bg-zinc-900 text-brand shadow-md" : "text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {item.icon}
                      {item.name}
                    </Link>
                  )
                })}
              </nav>

              <div className="p-4 border-t border-zinc-200">
                <button 
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    logout();
                  }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl w-full text-red-500 font-bold hover:bg-red-50 transition-colors"
                >
                  <LogOut size={20} />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
