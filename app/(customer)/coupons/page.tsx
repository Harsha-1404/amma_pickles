"use client";
import { motion } from "framer-motion";
import { Ticket, Loader2 } from "lucide-react";
import { useLivePromotions, useLiveProducts } from "@/hooks/useRealtime";
import { useAuthStore } from "@/lib/auth-store";

export default function CouponsPage() {
  const { promotions: coupons, loading } = useLivePromotions();
  const { products } = useLiveProducts();
  const { user_id } = useAuthStore();

  const now = new Date();

  const visibleCoupons = coupons.filter(c => !c.is_archived);

  const processedCoupons = visibleCoupons.map(coupon => {
    const isExpiredByDate = coupon.expiry_date ? new Date(coupon.expiry_date) <= now : false;
    const isExpiredByUsage = coupon.usage_limit ? coupon.used_count >= coupon.usage_limit : false;
    const isDeactivated = coupon.status !== 'Active';

    const isExpired = isExpiredByDate || isExpiredByUsage || isDeactivated;
    return { ...coupon, isExpired };
  });

  processedCoupons.sort((a, b) => {
    if (a.isExpired === b.isExpired) {
      if (!a.expiry_date && !b.expiry_date) return 0;
      if (!a.expiry_date) return 1;
      if (!b.expiry_date) return -1;
      return new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime();
    }
    return a.isExpired ? 1 : -1;
  });

  const activeCouponsCount = processedCoupons.filter(c => !c.isExpired).length;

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
        <div className="w-12 h-12 bg-brand rounded-full flex items-center justify-center">
          <Ticket size={24} className="text-zinc-900" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Available Coupons</h1>
          <p className="text-sm font-bold text-zinc-500">Apply these codes at checkout</p>
        </div>
      </div>

      {activeCouponsCount === 0 && (
        <div className="text-center py-16 bg-zinc-50 rounded-[2rem] border border-zinc-200 mb-8">
          <Ticket className="mx-auto mb-4 text-zinc-300" size={48} />
          <h2 className="text-lg font-bold text-zinc-900">No active offers available at the moment.</h2>
          <p className="text-sm text-zinc-500 mt-2">Check back later for exciting offers!</p>
        </div>
      )}

      <div className="space-y-6">
        {processedCoupons.map((coupon, i) => (
          <motion.div
            key={coupon.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`relative rounded-[2rem] p-6 overflow-hidden border-2 shadow-sm ${
              coupon.isExpired 
                ? "bg-zinc-50 border-zinc-200 opacity-60 cursor-not-allowed" 
                : "bg-white border-zinc-100"
            }`}
          >
            {/* Watermark for expired coupons */}
            {coupon.isExpired && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">
                <span className="text-zinc-200/50 font-black text-6xl -rotate-12 tracking-widest uppercase">
                  EXPIRED
                </span>
              </div>
            )}

            {!coupon.isExpired && (
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-brand/20 rounded-full blur-2xl pointer-events-none z-0" />
            )}
            
            {/* Expired Badge Top Right */}
            {coupon.isExpired && (
              <div className="absolute top-0 right-0 bg-zinc-400 text-white text-[10px] font-bold px-3 py-1.5 rounded-bl-xl tracking-widest uppercase z-10">
                Expired
              </div>
            )}

            <div className="relative z-10 flex justify-between items-start mb-4">
              <div className={`font-black px-4 py-2 rounded-xl tracking-widest border border-dashed text-lg ${
                coupon.isExpired 
                  ? "bg-zinc-200 text-zinc-500 border-zinc-300" 
                  : "bg-zinc-100 text-zinc-900 border-zinc-200"
              }`}>
                {coupon.code}
              </div>
              
              {!coupon.isExpired && coupon.is_first_order_only && (
                <span className="text-[10px] font-bold bg-brand text-zinc-900 px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
                  First Order
                </span>
              )}
            </div>

            <h3 className={`relative z-10 text-3xl font-black mb-2 tracking-tighter ${
              coupon.isExpired ? "text-zinc-400" : "text-[#FF5A00]"
            }`}>
              {coupon.discount_type === 'percentage' 
                ? `${coupon.discount_amount}%` 
                : coupon.discount_type === 'free_delivery'
                ? 'FREE DELIVERY'
                : `₹${coupon.discount_amount}`} 
              {coupon.discount_type !== 'free_delivery' && <span className={`text-base font-medium ml-1 tracking-normal ${
                coupon.isExpired ? "text-zinc-400" : "text-zinc-500"
              }`}>OFF</span>}
            </h3>
            
            <div className="relative z-10 space-y-2 mt-4 text-sm font-medium">
              <div className="flex gap-2">
                <span className="text-zinc-500 min-w-[80px]">Scope:</span>
                <span className={`${coupon.isExpired ? 'text-zinc-500' : 'text-zinc-900 font-bold'}`}>
                  {coupon.scope === 'entire_cart' ? 'Entire Cart' 
                    : coupon.scope === 'first_order' ? 'First Order Only' 
                    : coupon.scope === 'specific_categories' ? (coupon.applicable_categories || []).join(', ')
                    : 'Select Products'}
                </span>
              </div>
              {coupon.min_order > 0 && (
                <div className="flex gap-2">
                  <span className="text-zinc-500 min-w-[80px]">Min. Order:</span>
                  <span className={`${coupon.isExpired ? 'text-zinc-500' : 'text-zinc-900 font-bold'}`}>₹{coupon.min_order}</span>
                </div>
              )}
              {coupon.max_discount > 0 && coupon.discount_type === 'percentage' && (
                <div className="flex gap-2">
                  <span className="text-zinc-500 min-w-[80px]">Max Dis.:</span>
                  <span className={`${coupon.isExpired ? 'text-zinc-500' : 'text-zinc-900 font-bold'}`}>₹{coupon.max_discount}</span>
                </div>
              )}
              {coupon.expiry_date && (
                <div className="flex gap-2">
                  <span className="text-zinc-500 min-w-[80px]">Expires:</span>
                  <span className={`${coupon.isExpired ? 'text-red-500 font-bold' : 'text-zinc-900 font-bold'}`}>
                    {new Date(coupon.expiry_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

