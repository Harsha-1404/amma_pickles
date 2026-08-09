"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, MapPin, PhoneCall, Navigation, PackageCheck, CheckCircle2, Clock, Power } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { useLiveDrivers, useLiveOrders, useLiveCustomers } from "@/hooks/useRealtime";
import { updateOrderStatus as dbUpdateOrderStatus, updateDriver as dbUpdateDriver, updateDriverLocation } from "@/lib/db";
import { useRouter } from "next/navigation";
import { formatAddress } from "@/lib/geocoding";
import { toast } from "sonner";
import confetti from "canvas-confetti";

export default function DeliveryDashboard() {
  const router = useRouter();
  const { name, logout, user_id } = useAuthStore();
  const { drivers, loading } = useLiveDrivers();
  const { orders } = useLiveOrders();
  const { customers } = useLiveCustomers();
  
  const deliveryFeePerOrder = 40; // Default fee
  
  const currentDriver: any = drivers.find((d: any) => d.id === user_id);

  useEffect(() => {
    if (!loading && !currentDriver) {
      router.replace("/login");
    }
  }, [currentDriver, loading, router]);

  // Background GPS tracking (Only when Online)
  useEffect(() => {
    if (!currentDriver || !currentDriver.id || currentDriver.online_status !== 'Online') return;

    let watchId: number;

    if ("geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          updateDriverLocation(currentDriver.id, position.coords.latitude, position.coords.longitude)
            .catch(err => console.error("Failed to update GPS:", err));
        },
        (error) => {
          console.error("GPS Error:", error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [currentDriver?.id, currentDriver?.online_status]);

  const [activeTab, setActiveTab] = useState<"active" | "history">("active");

  const activeOrders = orders.filter((o: any) => o.driver_id === currentDriver?.id && (o.status === "Assigned" || o.status === "Picked Up"));
  const historyOrders = orders.filter((o: any) => o.driver_id === currentDriver?.id && o.status === "Delivered");

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleCall = (phone: string) => {
    window.location.href = `tel:+91${phone}`;
  };

  const handleNavigate = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, "_blank");
  };

  const toggleOnlineStatus = async () => {
    if (!currentDriver) return;
    const newStatus = currentDriver.online_status === 'Online' ? 'Offline' : 'Online';
    try {
      await dbUpdateDriver(currentDriver.id, { online_status: newStatus });
      toast.success(`You are now ${newStatus}`);
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleStatusUpdate = async (id: string, currentStatus: string) => {
    try {
      if (currentStatus === "Assigned") {
        await dbUpdateOrderStatus(id, "Picked Up");
        toast.success(`Order ${id} Picked Up!`);
      } else if (currentStatus === "Picked Up") {
        await dbUpdateOrderStatus(id, "Delivered");
        if (currentDriver) {
          await dbUpdateDriver(currentDriver.id, {
            total_earnings: (currentDriver.total_earnings || 0) + deliveryFeePerOrder,
            completed_orders: (currentDriver.completed_orders || 0) + 1,
            total_deliveries: (currentDriver.total_deliveries || 0) + 1
          });
        }
        
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 1 },
          colors: ['var(--color-brand)', '#ffffff', '#000000']
        });

        toast.success(`Order ${id} marked as Delivered! You earned ₹${deliveryFeePerOrder}`);
      }
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin"></div>
          <p className="text-zinc-500 font-bold tracking-wide text-sm">LOADING DASHBOARD</p>
        </div>
      </div>
    );
  }

  if (currentDriver && currentDriver.approval_status !== "Approved") {
    return (
      <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center font-sans p-6">
        <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mb-6">
          <Clock size={40} className="text-yellow-500" />
        </div>
        <h1 className="text-3xl font-black text-white text-center mb-2">Pending Approval</h1>
        <p className="text-zinc-400 text-center max-w-sm mb-8 font-medium">
          Your driver application (Code: <strong>{currentDriver.driver_code}</strong>) is currently being reviewed by our team. You will be able to access the dashboard once approved.
        </p>
        <button 
          onClick={handleLogout}
          className="bg-zinc-800 text-white font-bold px-6 py-3 rounded-xl hover:bg-zinc-700 transition-colors transition-all active:scale-95"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex flex-col font-sans">
      
      {/* Header */}
      <header className="bg-zinc-900 text-white px-6 pt-12 pb-6 rounded-b-[2.5rem] shadow-xl relative z-20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-brand text-black rounded-full flex items-center justify-center font-black text-xl">
              {currentDriver?.name ? currentDriver.name.charAt(0).toUpperCase() : "D"}
            </div>
            <div>
              <h1 className="font-bold leading-tight text-lg">{currentDriver?.name || "Partner"}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded font-bold">{currentDriver?.driver_code}</span>
                {currentDriver?.vehicle_type && <span className="text-xs text-zinc-400">{currentDriver.vehicle_type}</span>}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleOnlineStatus}
              className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 text-xs uppercase tracking-wider transition-all border ${currentDriver?.online_status === 'Online' ? 'bg-brand text-black border-brand shadow-[0_0_15px_color-mix(in_srgb,var(--color-brand)_30%,transparent)]' : 'bg-transparent text-zinc-500 border-zinc-700'}`}
            >
              <Power size={14} />
              {currentDriver?.online_status === 'Online' ? 'Online' : 'Offline'}
            </button>
            <button 
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-300 hover:text-white active:scale-95 transition-all"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Stats Row */}
        {currentDriver && (
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-zinc-800 rounded-2xl p-4 border border-zinc-700">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Total Earnings</p>
              <p className="font-black text-2xl text-brand">₹{currentDriver.total_earnings || 0}</p>
              <p className="text-xs text-zinc-500 mt-1">Pending: ₹{(currentDriver.total_earnings || 0) - (currentDriver.paid_earnings || 0)}</p>
            </div>
            <div className="bg-zinc-800 rounded-2xl p-4 border border-zinc-700">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Deliveries</p>
              <p className="font-black text-2xl text-white">{historyOrders.length}</p>
              <p className="text-xs text-zinc-500 mt-1">{activeOrders.length} Pending</p>
            </div>
          </div>
        )}

        {/* Tab Toggle */}
        <div className="bg-zinc-800 p-1 rounded-full flex relative">
          <motion.div 
            className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-brand rounded-full"
            animate={{ left: activeTab === 'active' ? '4px' : 'calc(50%)' }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          />
          <button 
            onClick={() => setActiveTab("active")}
            className={`flex-1 py-3 text-sm font-bold z-10 transition-colors ${activeTab === 'active' ? 'text-black' : 'text-zinc-400'}`}
          >
            Active Orders ({activeOrders.length})
          </button>
          <button 
            onClick={() => setActiveTab("history")}
            className={`flex-1 py-3 text-sm font-bold z-10 transition-colors ${activeTab === 'history' ? 'text-black' : 'text-zinc-400'}`}
          >
            History ({historyOrders.length})
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 p-6 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === "active" ? (
            <motion.div 
              key="active"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4 pb-20"
            >
              {currentDriver?.online_status === 'Offline' ? (
                <div className="flex flex-col items-center justify-center h-64 text-zinc-400">
                  <Power size={48} className="mb-4 opacity-50" />
                  <p className="font-bold text-lg text-zinc-600">You are offline</p>
                  <p className="text-sm font-medium">Go online to receive new orders.</p>
                </div>
              ) : activeOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-zinc-400">
                  <PackageCheck size={48} className="mb-4 opacity-50" />
                  <p className="font-bold text-lg text-zinc-600">Waiting for orders...</p>
                </div>
              ) : (
                activeOrders.map((order: any) => {
                  const customer = customers.find((c: any) => c.id === order.customer_id);
                  return (
                  <motion.div 
                    key={order.id}
                    layout
                    className="bg-white rounded-[2rem] p-6 shadow-md border border-zinc-100 relative overflow-hidden"
                  >
                    {order.status === "Picked Up" && (
                      <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                        In Transit
                      </div>
                    )}
                    
                    <div className="flex justify-between items-start mb-4 pt-1">
                      <div>
                        <h3 className="font-black text-xl text-zinc-900">{customer?.name || "Unknown"}</h3>
                        <p className="text-sm font-medium text-zinc-500">#{order.id.slice(0, 8)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-zinc-500 font-medium">To Collect</p>
                        <p className={`font-black text-lg ${order.payment_method === 'COD' ? 'text-red-500' : 'text-green-500'}`}>
                          {order.payment_method === 'COD' ? `₹${order.total_amount}` : 'PAID'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 mb-6">
                      <div className="flex gap-3">
                        <div className="mt-1"><MapPin size={18} className="text-[#FF5A00]" /></div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase">Delivery Address</p>
                          <p className="font-bold text-sm text-zinc-900 leading-snug">{formatAddress(order.delivery_address)}</p>
                        </div>
                      </div>
                    </div>

                    {/* Navigation Button - Most Prominent */}
                    <button 
                      onClick={() => handleNavigate(order.latitude, order.longitude)}
                      className="w-full bg-blue-50 text-blue-600 font-black rounded-2xl py-4 flex items-center justify-center gap-2 mb-3 active:scale-95 transition-transform"
                    >
                      <Navigation size={20} /> Open in Google Maps
                    </button>

                    <div className="flex gap-3">
                      <button 
                        onClick={() => handleCall(customer?.phone)}
                        className="w-14 h-14 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-700 active:scale-95 transition-transform shrink-0"
                      >
                        <PhoneCall size={24} />
                      </button>
                      <button 
                        onClick={() => handleStatusUpdate(order.id, order.status)}
                        className={`flex-1 text-white font-black rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg ${order.status === 'Assigned' ? 'bg-zinc-900' : 'bg-brand text-black'}`}
                      >
                        {order.status === "Assigned" ? "Mark Picked Up" : "Mark Delivered"}
                      </button>
                    </div>
                  </motion.div>
                  )
                })
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              {historyOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-zinc-400">
                  <CheckCircle2 size={48} className="mb-4 opacity-50" />
                  <p className="font-bold text-lg text-zinc-600">No history yet.</p>
                </div>
              ) : (
                historyOrders.map((order: any) => {
                  const customer = customers.find((c: any) => c.id === order.customer_id);
                  return (
                  <div key={order.id} className="bg-white rounded-2xl p-4 shadow-sm border border-zinc-100 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-zinc-900">{customer?.name || "Unknown"}</p>
                      <p className="text-xs text-zinc-500">{new Date(order.created_at).toLocaleDateString()} • {order.id.slice(0, 8)}...</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">₹{order.total_amount}</p>
                      <p className="text-[10px] font-bold text-zinc-400 uppercase">Delivered</p>
                    </div>
                  </div>
                  )
                })
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}
