"use client";
import { motion } from "framer-motion";
import { CheckCircle2, ChevronRight, ShoppingBag, MapPin } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveOrders } from "@/hooks/useRealtime";
import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import Link from "next/link";

import { Suspense } from "react";

function OrderSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const { orders, loading } = useLiveOrders();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    
    // Fire confetti when page loads
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults, particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults, particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);

    return () => clearInterval(interval);
  }, []);

  if (!isClient) return null;

  if (loading) {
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
        <button onClick={() => router.replace("/products")} className="px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold mt-4">
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6 relative overflow-hidden">
      
      {/* Background Confetti / Decor */}
      <div className="absolute inset-0 pointer-events-none opacity-50 flex items-center justify-center">
        <div className="w-[500px] h-[500px] rounded-full bg-brand blur-[150px] mix-blend-multiply opacity-20"></div>
      </div>

      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", bounce: 0.5 }}
        className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-xl relative z-10"
      >
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.2 }}
          className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-500 shadow-inner"
        >
          <CheckCircle2 size={40} />
        </motion.div>

        <h1 className="text-3xl font-black text-zinc-900 mb-2 tracking-tight">Order Placed!</h1>
        <p className="text-zinc-500 font-medium mb-6">
          Thank you for your order. It is now being processed.
        </p>

        <div className="bg-zinc-50 rounded-2xl p-4 text-left mb-8 border border-zinc-100">
          <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider mb-1">Order ID</p>
          <p className="text-lg font-black text-zinc-900 mb-4">{order.id}</p>

          <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider mb-1">Amount Paid</p>
          <p className="text-lg font-black text-zinc-900">₹{order.total_amount}</p>
        </div>

        <div className="space-y-3">
          <Link 
            href={`/orders/track?id=${order.id}`}
            className="w-full flex items-center justify-between bg-zinc-900 text-brand font-bold py-4 px-6 rounded-2xl hover:bg-zinc-800 active:scale-95 transition-all"
          >
            <span className="flex items-center gap-2">
              <MapPin size={18} /> Track Order
            </span>
            <ChevronRight size={18} />
          </Link>

          <button 
            onClick={() => router.replace("/products")}
            className="w-full flex items-center justify-between bg-zinc-100 text-zinc-700 font-bold py-4 px-6 rounded-2xl hover:bg-zinc-200 active:scale-95 transition-all"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag size={18} /> Continue Shopping
            </span>
            <ChevronRight size={18} />
          </button>
        </div>
      </motion.div>

    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F2F1E8] flex items-center justify-center font-bold text-zinc-500">Loading...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
