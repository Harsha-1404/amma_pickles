"use client";
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Share2, Loader2, Phone, Truck } from "lucide-react";
import Link from "next/link";
import { useLiveOrders, useLiveDrivers } from "@/hooks/useRealtime";
import { toast } from "sonner";

import { Suspense } from "react";

function OrderTrackingContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  
  const { orders, loading: ordersLoading } = useLiveOrders();
  const { drivers, loading: driversLoading } = useLiveDrivers();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  if (ordersLoading) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6">
        
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-4 mt-8">
        <div className="animate-pulse bg-zinc-200/80 h-32 w-full rounded-2xl"></div>
        <div className="animate-pulse bg-zinc-200/80 h-16 w-full rounded-2xl"></div>
        <div className="animate-pulse bg-zinc-200/80 h-64 w-full rounded-2xl"></div>
      </div>

      </div>
    );
  }

  const order = orders.find((o: any) => o.id === id);

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6">
        <h2 className="text-2xl font-black text-zinc-900 mb-2">Order Not Found</h2>
        <p className="text-zinc-500 mb-6">We couldn't find the tracking details for this order.</p>
        <button onClick={() => router.back()} className="px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold">
          Go Back
        </button>
      </div>
    );
  }

  const driver = order.driver_id ? drivers.find((d: any) => d.id === order.driver_id) : null;

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success("Order status is up to date!");
    }, 1500);
  };

  const timelineSteps = ["Pending", "Confirmed", "Assigned", "Picked Up", "Delivered"];
  const currentStepIndex = timelineSteps.indexOf(order.status);
  
  const getTimelineSubtext = (step: string) => {
    switch(step) {
      case "Pending": return "Received";
      case "Confirmed": return "Preparing";
      case "Assigned": return "Assigned";
      case "Picked Up": return "Shipped";
      case "Delivered": return "Delivered";
      default: return "";
    }
  };

  // Create formatted time from order date for the main widget
  const orderDate = new Date(order.created_at);
  const timeString = orderDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateString = orderDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#F2F1E8] flex flex-col font-sans relative overflow-x-hidden"
    >
      {/* Abstract Route Graphic */}
      <div className="absolute top-0 left-0 right-0 h-[60vh] bg-[#e5e3d4] overflow-hidden z-0">
        <svg className="w-full h-full opacity-30 text-zinc-400" viewBox="0 0 400 400" fill="none">
           <path d="M50 100 Q 150 50 200 150 T 350 100" stroke="currentColor" strokeWidth="2" strokeDasharray="5,5" />
           <path d="M100 200 L 250 100" stroke="currentColor" strokeWidth="2" />
           <path d="M150 300 Q 250 250 300 350" stroke="currentColor" strokeWidth="2" strokeDasharray="5,5" />
           <circle cx="200" cy="150" r="4" fill="currentColor" />
           <circle cx="350" cy="100" r="4" fill="currentColor" />
           {/* Abstract lines */}
           <path d="M-50 150 L 450 300" stroke="white" strokeWidth="8" opacity="0.5" />
           <path d="M 150 -50 L 200 450" stroke="white" strokeWidth="6" opacity="0.5" />
        </svg>
        
        {/* Status Indicators */}
        <div className="absolute top-[35%] left-[45%] w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg">
          <span className="text-xl">🏍️</span>
        </div>
        <div className="absolute top-[45%] left-[70%] w-6 h-6 border-4 border-white bg-green-500 rounded-full shadow-lg"></div>
      </div>

      {/* Top Navigation */}
      <header className="px-6 pt-12 flex justify-between items-center relative z-20">
        <button 
          onClick={() => router.back()}
          className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform"
        >
          <ChevronLeft size={24} className="text-zinc-800" />
        </button>
        <button className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform">
          <Share2 size={20} className="text-zinc-600" />
        </button>
      </header>

      {/* Upper Tracking Widget (White Card) */}
      <div className="px-6 mt-6 relative z-20">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", delay: 0.1 }}
          className="bg-white rounded-3xl p-6 shadow-xl text-center"
        >
          <h2 className="text-xl font-bold text-zinc-900 mb-1">Order {order.status}</h2>
          <p className="text-xs text-zinc-500 mb-4 uppercase font-semibold">{dateString}</p>
          <div className="text-5xl font-black text-zinc-900 mb-2 tracking-tighter">{timeString}</div>
          <p className="text-brand font-bold text-sm">Order Placed At</p>
        </motion.div>
      </div>

      <div className="flex-1"></div>

      {/* Dark Themed Progress Interface */}
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-zinc-900 rounded-t-[3rem] text-white px-6 pt-8 pb-12 relative z-20 shadow-2xl mt-8"
      >
        <div className="w-12 h-1 bg-zinc-700 rounded-full mx-auto mb-6"></div>
        
        <div className="text-center mb-8">
          <h3 className="text-lg font-bold mb-1">Status: {order.status}</h3>
          <p className="text-zinc-400 text-sm">
            {order.status === "Pending" && "Order received, awaiting confirmation."}
            {order.status === "Confirmed" && "Order confirmed, preparing for dispatch."}
            {order.status === "Assigned" && "Driver assigned, awaiting pickup."}
            {order.status === "Picked Up" && "Out for delivery!"}
            {order.status === "Delivered" && "Successfully delivered."}
            {order.status === "Cancelled" && "Order has been cancelled."}
          </p>
        </div>

        {/* Big Delivery Graphic area */}
        <div className="flex justify-center mb-8">
           <motion.div 
             animate={{ x: [-10, 10, -10] }}
             transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
             className="text-6xl drop-shadow-2xl"
           >
             {order.status === "Picked Up" ? "🏍️" : "📦"}
           </motion.div>
        </div>

        {/* Driver Details Card (If Assigned) */}
        {driver && (
          <div className="bg-zinc-800 rounded-3xl p-4 flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-full bg-zinc-700 flex items-center justify-center text-brand shrink-0">
              <Truck size={20} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-0.5">Delivery Partner</p>
              <p className="font-bold text-white text-lg leading-tight">{driver.name}</p>
              <p className="font-medium text-zinc-300 text-sm">{driver.phone}</p>
            </div>
            <a href={`tel:${driver.phone}`} className="w-10 h-10 bg-brand text-black rounded-full flex items-center justify-center active:scale-95 transition-transform shrink-0">
              <Phone size={16} fill="currentColor" />
            </a>
          </div>
        )}

        {/* Linear Stepper Component (5 steps) */}
        {order.status !== "Cancelled" && (
          <div className="relative mb-12">
            {/* Background Track */}
            <div className="absolute top-3 left-0 w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
               {/* Progress Fill */}
               <motion.div 
                 initial={{ width: 0 }}
                 animate={{ width: `${(currentStepIndex / 4) * 100}%` }}
                 transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
                 className="h-full bg-brand rounded-full"
               ></motion.div>
            </div>

            <div className="flex justify-between relative z-10 px-1">
              {timelineSteps.map((step, idx) => {
                const isCompleted = currentStepIndex > idx;
                const isCurrent = currentStepIndex === idx;

                return (
                  <div key={step} className="flex flex-col items-center gap-3">
                    {/* Node */}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 border-zinc-900 ${isCurrent ? 'bg-white shadow-[0_0_15px_rgba(204,255,0,0.8)] scale-125' : isCompleted ? 'bg-white shadow-[0_0_10px_rgba(204,255,0,0.5)]' : 'bg-zinc-700'}`}>
                      {(isCurrent || isCompleted) && (
                        <div className={`w-2 h-2 rounded-full ${isCurrent ? 'bg-brand w-3 h-3 animate-pulse' : 'bg-brand'}`}></div>
                      )}
                    </div>
                    {/* Label */}
                    <div className={`text-[10px] font-medium text-center w-14 leading-tight ${isCurrent ? 'text-brand font-bold' : isCompleted ? 'text-zinc-300' : 'text-zinc-500'}`}>
                      {getTimelineSubtext(step)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Button */}
        <button 
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="w-full flex items-center justify-center gap-2 border border-zinc-600 rounded-full py-4 text-brand font-bold mb-6 hover:bg-zinc-800 active:scale-95 transition-all disabled:opacity-70 disabled:active:scale-100"
        >
          {isRefreshing ? <Loader2 size={20} className="animate-spin" /> : null}
          {isRefreshing ? "Refreshing..." : "Refresh Tracking Status"}
        </button>

        <div className="text-center text-xs text-zinc-500 font-medium">
          Need Help? <span className="text-white font-bold cursor-pointer hover:underline">Chat With Support</span>
        </div>

      </motion.div>

    </motion.div>
  );
}

export default function OrderTracking() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-zinc-500">Loading Tracking...</div>}>
      <OrderTrackingContent />
    </Suspense>
  );
}
