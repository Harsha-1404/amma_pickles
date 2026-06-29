"use client";

import { motion } from "framer-motion";
import { Ticket, Loader2 } from "lucide-react";
import { useLivePromotions, useLiveProducts } from "@/hooks/useRealtime";
import { useAuthStore } from "@/lib/auth-store";

export default function CouponsPage() {
  const { promotions: coupons, loading } = useLivePromotions();
  const { products } = useLiveProducts();
  const { user_id } = useAuthStore();

  const activeCoupons = coupons.filter(c => c.status === 'Active' && !c.is_archived);

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-zinc-400 mb-4" size={40} />
        <p className="text-zinc-500 font-medium">Loading coupons...</p>
      </div>
    );
  }

  return (
    <div className="pb-32 px-6 pt-6 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 bg-[#CCFF00] rounded-full flex items-center justify-center">
          <Ticket size={24} className="text-zinc-900" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Available Coupons</h1>
          <p className="text-sm font-bold text-zinc-500">Apply these codes at checkout</p>
        </div>
      </div>

      {activeCoupons.length === 0 ? (
        <div className="text-center py-16 bg-zinc-50 rounded-[2rem] border border-zinc-200">
          <Ticket className="mx-auto mb-4 text-zinc-300" size={48} />
          <h2 className="text-lg font-bold text-zinc-900">No coupons available</h2>
          <p className="text-sm text-zinc-500 mt-2">Check back later for exciting offers!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {activeCoupons.map((coupon, i) => (
            <motion.div
              key={coupon.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white border-2 border-zinc-100 rounded-[2rem] p-6 shadow-sm overflow-hidden relative"
            >
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-[#CCFF00]/20 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex justify-between items-start mb-4">
                <div className="bg-zinc-100 text-zinc-900 font-black px-4 py-2 rounded-xl tracking-widest border border-zinc-200 border-dashed text-lg">
                  {coupon.code}
                </div>
                {coupon.is_first_order_only && (
                  <span className="text-[10px] font-bold bg-[#CCFF00] text-zinc-900 px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
                    First Order
                  </span>
                )}
              </div>

              <h3 className="text-3xl font-black text-[#FF5A00] mb-2 tracking-tighter">
                {coupon.discount_type === 'percentage' 
                  ? `${coupon.discount_amount}%` 
                  : coupon.discount_type === 'free_delivery'
                  ? 'FREE DELIVERY'
                  : `₹${coupon.discount_amount}`} 
                {coupon.discount_type !== 'free_delivery' && <span className="text-base font-medium text-zinc-500 ml-1 tracking-normal">OFF</span>}
              </h3>
              
              <div className="space-y-2 mt-4 text-sm font-medium">
                <div className="flex gap-2">
                  <span className="text-zinc-500 min-w-[80px]">Scope:</span>
                  <span className="text-zinc-900 font-bold">
                    {coupon.scope === 'entire_cart' ? 'Entire Cart' 
                      : coupon.scope === 'first_order' ? 'First Order Only' 
                      : coupon.scope === 'specific_categories' ? (coupon.applicable_categories || []).join(', ')
                      : 'Select Products'}
                  </span>
                </div>
                {coupon.min_order > 0 && (
                  <div className="flex gap-2">
                    <span className="text-zinc-500 min-w-[80px]">Min. Order:</span>
                    <span className="text-zinc-900 font-bold">₹{coupon.min_order}</span>
                  </div>
                )}
                {coupon.max_discount > 0 && coupon.discount_type === 'percentage' && (
                  <div className="flex gap-2">
                    <span className="text-zinc-500 min-w-[80px]">Max Dis.:</span>
                    <span className="text-zinc-900 font-bold">₹{coupon.max_discount}</span>
                  </div>
                )}
                {coupon.expiry_date && (
                  <div className="flex gap-2">
                    <span className="text-zinc-500 min-w-[80px]">Expires:</span>
                    <span className="text-zinc-900 font-bold">
                      {new Date(coupon.expiry_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
