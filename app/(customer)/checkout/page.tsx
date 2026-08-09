"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, Loader2, MapPin, CreditCard, Banknote, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/store";
import { createOrder, Order, OrderItem } from "@/lib/db";
import { useLivePromotions } from "@/hooks/useRealtime";
import { useAuthStore, StructuredAddress } from "@/lib/auth-store";
import { useTenantStore } from "@/lib/tenant-store";
import { paymentService } from "@/lib/payment-service";
import { formatAddress } from "@/lib/geocoding";
import { evaluatePromotions, EvaluatedPromotion } from "@/lib/promotions";
import { toast } from "sonner";

export default function CheckoutView() {
  const router = useRouter();
  const clearCart = useCartStore((state) => state.clearCart);
  const items = useCartStore((state) => state.items);
  const tenantProfile = useTenantStore((state) => state.profile);
  
  const { name, phone, address: authAddress, email, latitude, longitude, user_id } = useAuthStore();
  
  const { promotions } = useLivePromotions();

  const totalPrice = items.reduce((total, item) => total + (item.price * item.quantity), 0);

  const [paymentMethod, setPaymentMethod] = useState<"Online" | "COD">("Online");
  const [isProcessing, setIsProcessing] = useState(false);
  const orderCompletedRef = useRef(false);

  const [couponCode, setCouponCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<EvaluatedPromotion | null>(null);
  
  // Real-time evaluated promotions
  const [evaluatedList, setEvaluatedList] = useState<EvaluatedPromotion[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const getDefaultAddress = (): StructuredAddress => {
    if (!authAddress) return { houseNo: "", street: "", locality: "", city: "", district: "", state: "", pincode: "" };
    if (typeof authAddress === "object") return authAddress;
    try {
      const parsed = JSON.parse(authAddress);
      if (parsed && typeof parsed === "object" && parsed.city) return parsed;
    } catch {}
    return { houseNo: "", street: "", locality: authAddress as string, city: "", district: "", state: "", pincode: "" };
  };

  const [address, setAddress] = useState<StructuredAddress>(getDefaultAddress());
  const [customerName, setCustomerName] = useState(name || "");

  // CHECKOUT GUARD: Prevent checkout if cart is empty (but NOT after a successful order)
  useEffect(() => {
    if (items.length === 0 && !orderCompletedRef.current) {
      toast.error("Your cart is empty. Redirecting to catalog...");
      router.replace("/products");
    }
  }, [items.length, router]);

  // LIVE PROMOTION ENGINE
  useEffect(() => {
    let mounted = true;
    const runEvaluation = async () => {
      setIsValidating(true);
      try {
         // Auto evaluate all promotions
         const evaluated = await evaluatePromotions(
           totalPrice,
           items,
           user_id ?? undefined,
           address.city,
           paymentMethod
         );
         if (mounted) {
            setEvaluatedList(evaluated);

            // Re-validate currently applied promo if necessary
            if (appliedPromo) {
               const currentlyApplied = evaluated.find(p => p.id === appliedPromo.id);
               if (!currentlyApplied || !currentlyApplied.is_eligible) {
                  toast.error("Your applied promotion is no longer eligible.");
                  setAppliedPromo(null);
               } else if (currentlyApplied.calculated_discount !== appliedPromo.calculated_discount) {
                  setAppliedPromo(currentlyApplied); // update discount
               }
            }
         }
      } catch(e) {
         console.error("Evaluation Error", e);
      } finally {
         if(mounted) setIsValidating(false);
      }
    };
    // Run evaluation whenever cart, location, payment, or active promos change
    runEvaluation();

    return () => { mounted = false; };
  }, [totalPrice, items, user_id, address.city, paymentMethod, promotions]);

  const handleValidateManualCode = async () => {
    if (!couponCode) return;
    setIsValidating(true);
    try {
      const evaluated = await evaluatePromotions(
        totalPrice, items, user_id ?? undefined, address.city, paymentMethod, couponCode
      );
      
      const promo = evaluated.find(p => p.is_eligible);
      if (promo) {
        setAppliedPromo(promo);
        setCouponCode("");
        toast.success(`Promotion applied! ₹${promo.calculated_discount} discount.`);
      } else {
        const failedPromo = evaluated[0];
        toast.error(failedPromo?.rejection_reason || "Invalid or ineligible code");
      }
    } catch (e: any) {
      toast.error("Error validating code");
    } finally {
      setIsValidating(false);
    }
  };

  const handleApplyBest = (promo: EvaluatedPromotion) => {
     setAppliedPromo(promo);
     toast.success(`Applied ${promo.code}!`);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
  };

  const handlePlaceOrder = async () => {
    // GUARD: Prevent double submission (ref is more reliable than state for rapid clicks)
    if (isProcessing || orderCompletedRef.current) return;
    
    if (!customerName || !address.locality || !address.city || !phone) {
      toast.error("Please ensure your profile and address are complete.");
      return;
    }

    setIsProcessing(true);

    try {
      let finalPaymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded' = 'Pending';
      let transactionId: string | undefined = undefined;
      
      let deliveryFee = appliedPromo?.discount_type === 'free_delivery' ? 0 : 40;
      let finalDiscount = appliedPromo?.discount_type === 'free_delivery' ? 0 : (appliedPromo?.calculated_discount || 0);
      const finalPayable = Math.max(0, totalPrice + deliveryFee - finalDiscount);

      // Branch based on Payment Method
      if (paymentMethod === "Online") {
        const response = await paymentService.processPayment(finalPayable);
        
        if (!response.success) {
          toast.error(response.error || "Payment failed. Please try again.");
          setIsProcessing(false);
          return; // Stop flow to allow retry
        }
        
        finalPaymentStatus = 'Paid';
        transactionId = response.transactionId;
        toast.success("Payment successful!");
      } else {
        finalPaymentStatus = 'Pending';
      }

      // Build Order securely (Server validates the promotion atomic lock)
      const newOrder = await createOrder({
        customer_id: user_id || "guest",
        payment_method: paymentMethod === 'Online' ? 'Razorpay (Cards/UPI)' : 'COD',
        payment_status: finalPaymentStatus,
        transaction_id: transactionId,
        delivery_address: address,
        latitude: latitude || 16.5062,
        longitude: longitude || 80.6480,
      }, items.map(item => ({
        productId: item.productId,
        product_name: item.name,
        weight: item.weight,
        quantity: item.quantity,
        price: item.price
      })), appliedPromo?.code); // passing code, not the raw discount
      
      // Complete Order Flow — mark as done BEFORE clearing cart
      // so the checkout guard doesn't redirect to /products
      orderCompletedRef.current = true;
      clearCart();
      
      // Navigate to success page
      router.replace(`/orders/success?id=${newOrder.id}`);

    } catch (err: any) {
      console.error("Checkout error (raw):", err);
      console.error("Checkout error (stringified):", JSON.stringify(err, Object.getOwnPropertyNames(err)));
      const msg = err?.message || err?.error_description || (typeof err === 'string' ? err : "An unexpected error occurred during checkout.");
      toast.error(msg);
      setIsProcessing(false);
    }
  };

  const bestPromo = evaluatedList.find(p => p.is_eligible);
  
  const baseDeliveryFee = tenantProfile?.delivery_fee ?? 40;
  const freeDeliveryThreshold = tenantProfile?.free_delivery_threshold ?? 500;
  const deliveryFee = (appliedPromo?.discount_type === 'free_delivery' || totalPrice >= freeDeliveryThreshold) ? 0 : baseDeliveryFee;
  
  const currentDiscount = appliedPromo?.discount_type === 'free_delivery' ? 0 : (appliedPromo?.calculated_discount || 0);

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex flex-col font-sans pb-32">
      {/* Top Navigation */}
      <header className="px-6 pt-12 pb-4 flex items-center gap-4 bg-[#F2F1E8] sticky top-0 z-20">
        <button 
          onClick={() => router.back()}
          className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
        >
          <ChevronLeft size={24} className="text-zinc-800" />
        </button>
        <h1 className="text-2xl font-black text-zinc-900">Checkout</h1>
      </header>

      <div className="px-6 mt-4 flex-1 space-y-6">
        
        {/* Address Section */}
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
              <MapPin size={16} />
            </div>
            <h2 className="font-bold text-zinc-900">Delivery Address</h2>
          </div>
          
          <div className="space-y-4">
            <input 
              type="text" 
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Full Name" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
            />
            <input 
              type="text" 
              value={address.houseNo}
              onChange={(e) => setAddress({...address, houseNo: e.target.value})}
              placeholder="House / Flat No" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
            />
            <input 
              type="text" 
              value={address.locality}
              onChange={(e) => setAddress({...address, locality: e.target.value})}
              placeholder="Street / Area / Locality" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
            />
            <div className="flex gap-4">
              <input 
                type="text" 
                value={address.city}
                onChange={(e) => setAddress({...address, city: e.target.value})}
                placeholder="City" 
                className="w-1/2 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
              />
              <input 
                type="text" 
                value={address.pincode}
                onChange={(e) => setAddress({...address, pincode: e.target.value})}
                placeholder="PIN Code" 
                className="w-1/2 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
              />
            </div>
          </div>
        </section>

        {/* Promotion Engine UI */}
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-brand/20 rounded-bl-full pointer-events-none" />
          
          <div className="flex items-center gap-3 mb-4">
             <div className="w-8 h-8 rounded-full bg-brand/50 flex items-center justify-center text-zinc-900">
               <Sparkles size={16} />
             </div>
             <h2 className="font-bold text-zinc-900">Offers & Benefits</h2>
          </div>

          {appliedPromo ? (
            <div className="flex items-center justify-between bg-brand/10 border border-brand rounded-xl px-4 py-4 relative z-10">
              <div>
                <p className="font-black text-zinc-900 tracking-wider uppercase">{appliedPromo.code}</p>
                <p className="text-xs font-medium text-zinc-600 mt-1">
                  {appliedPromo.discount_type === 'free_delivery' ? 'Free Delivery Applied' : 
                   appliedPromo.discount_type === 'bogo' ? 'BOGO Offer Applied' : 
                   `₹${appliedPromo.calculated_discount} discount applied`}
                </p>
              </div>
              <button onClick={handleRemovePromo} className="text-zinc-500 font-bold text-xs bg-white px-3 py-2 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-all active:scale-95">
                Remove
              </button>
            </div>
          ) : (
            <div className="space-y-4 relative z-10">
              
              {/* Manual Input */}
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Have a promo code?" 
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 outline-none focus:border-zinc-400 focus:bg-white uppercase tracking-wider font-bold text-zinc-900"
                />
                <button 
                  onClick={handleValidateManualCode}
                  disabled={!couponCode || isValidating}
                  className="bg-zinc-900 text-brand font-bold px-6 rounded-xl hover:bg-zinc-800 disabled:opacity-70 flex-shrink-0 transition-all active:scale-95"
                >
                  {isValidating ? <Loader2 className="animate-spin mx-auto" size={20} /> : "Apply"}
                </button>
              </div>

              {/* Best Available Promotion */}
              {bestPromo && !isValidating && (
                <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center justify-between">
                   <div>
                      <p className="text-xs font-bold text-zinc-500 uppercase">Best Available</p>
                      <p className="font-black text-zinc-900 tracking-wider uppercase mt-1">{bestPromo.code}</p>
                      <p className="text-xs font-medium text-green-600 mt-1">
                        Save {bestPromo.discount_type === 'free_delivery' ? '₹40 (Free Delivery)' : `₹${bestPromo.calculated_discount}`}
                      </p>
                   </div>
                   <button 
                     onClick={() => handleApplyBest(bestPromo)}
                     className="bg-zinc-100 text-zinc-900 font-bold px-4 py-2 rounded-lg text-sm hover:bg-zinc-200 transition-colors"
                   >
                     Apply
                   </button>
                </div>
              )}
              
            </div>
          )}
        </section>

        {/* Payment Methods Section */}
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <CreditCard size={16} />
            </div>
            <h2 className="font-bold text-zinc-900">Payment Method</h2>
          </div>
          
          <div className="space-y-3">
            <button 
              onClick={() => setPaymentMethod("Online")}
              className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-colors active:scale-95 ${paymentMethod === 'Online' ? 'border-brand bg-zinc-900 text-white' : 'border-zinc-100 hover:border-zinc-200'}`}
            >
              <div className="flex items-center gap-3">
                <CreditCard size={20} className={paymentMethod === 'Online' ? 'text-brand' : 'text-zinc-500'} />
                <span className="font-bold">Pay Online (Cards/UPI)</span>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'Online' ? 'border-brand' : 'border-zinc-300'}`}>
                {paymentMethod === 'Online' && <div className="w-2.5 h-2.5 rounded-full bg-brand"></div>}
              </div>
            </button>

            <button 
              onClick={() => setPaymentMethod("COD")}
              className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-colors active:scale-95 ${paymentMethod === 'COD' ? 'border-brand bg-zinc-900 text-white' : 'border-zinc-100 hover:border-zinc-200'}`}
            >
              <div className="flex items-center gap-3">
                <Banknote size={20} className={paymentMethod === 'COD' ? 'text-brand' : 'text-zinc-500'} />
                <span className="font-bold">Cash on Delivery</span>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'COD' ? 'border-brand' : 'border-zinc-300'}`}>
                {paymentMethod === 'COD' && <div className="w-2.5 h-2.5 rounded-full bg-brand"></div>}
              </div>
            </button>
          </div>
        </section>

      </div>

      {/* Floating Checkout Footer */}
      <motion.div 
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] p-6 z-40 bg-gradient-to-t from-[#F2F1E8] via-[#F2F1E8]/90 to-transparent pointer-events-none"
      >
        <div className="pointer-events-auto">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePlaceOrder}
            disabled={isProcessing || items.length === 0}
            className="w-full bg-brand text-black font-black text-lg rounded-full py-5 text-center shadow-[0_10px_30px_rgba(204,255,0,0.4)] disabled:opacity-80 disabled:cursor-not-allowed transition-all hover:shadow-[0_10px_40px_color-mix(in_srgb,var(--color-brand)_60%,transparent)]"
          >
            {isProcessing ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="animate-spin" size={20} /> Processing...
              </span>
            ) : (
              <span className="flex justify-between items-center px-4">
                <span>{paymentMethod === 'Online' ? 'Pay Now' : 'Place Order'}</span>
                <span>₹{Math.max(0, totalPrice + deliveryFee - currentDiscount)}</span>
              </span>
            )}
          </motion.button>
        </div>
      </motion.div>

    </div>
  );
}
