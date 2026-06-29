"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Download, RotateCcw, ArrowRight, User, Phone, MapPin, Truck, CheckCircle2, Clock, Wallet } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useLiveOrders, useLiveDrivers } from "@/hooks/useRealtime";
import { useAuthStore } from "@/lib/auth-store";
import { useCartStore } from "@/lib/store";
import { formatAddress } from "@/lib/geocoding";
import { toast } from "sonner";

import { Suspense } from "react";

function OrderDetailsContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  
  const { orders, loading: ordersLoading } = useLiveOrders();
  const { drivers, loading: driversLoading } = useLiveDrivers();
  const { name: authName, phone: authPhone } = useAuthStore();
  const { addItem } = useCartStore();
  
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  if (ordersLoading) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const order = orders.find((o: any) => o.id === id);

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6">
        <h2 className="text-2xl font-black text-zinc-900 mb-2">Order Not Found</h2>
        <p className="text-zinc-500 mb-6">We couldn't find the details for this order.</p>
        <button onClick={() => router.back()} className="px-6 py-3 bg-zinc-900 text-white rounded-xl font-bold">
          Go Back
        </button>
      </div>
    );
  }

  const driver = order.driver_id ? drivers.find((d: any) => d.id === order.driver_id) : null;
  const isDelivered = order.status === "Delivered";
  const isCancelled = order.status === "Cancelled";

  const handleOrderAgain = () => {
    order.order_items.forEach((item: any) => {
      addItem({
        productId: item.product_id,
        name: item.product_name,
        image: "", // TODO: Get image if needed, or leave blank
        weight: item.weight,
        price: item.price,
        quantity: item.quantity,
      });
    });
    toast.success("Items added to cart!");
    router.push("/cart");
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-yellow-100 text-yellow-700';
      case 'Confirmed': return 'bg-blue-100 text-blue-700';
      case 'Assigned': return 'bg-indigo-100 text-indigo-700';
      case 'Picked Up': return 'bg-orange-100 text-orange-700';
      case 'Delivered': return 'bg-green-100 text-green-700';
      case 'Cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-zinc-100 text-zinc-700';
    }
  };

  const timelineSteps = ["Pending", "Confirmed", "Assigned", "Picked Up", "Delivered"];
  const currentStepIndex = timelineSteps.indexOf(order.status);

  return (
    <div className="min-h-screen bg-[#F2F1E8] font-sans pb-32">
      
      {/* Non-Printable Header */}
      <header className="px-6 pt-12 pb-4 flex items-center justify-between sticky top-0 z-20 bg-[#F2F1E8] print:hidden">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.back()}
            className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
          >
            <ChevronLeft size={24} className="text-zinc-800" />
          </button>
          <h1 className="text-2xl font-black text-zinc-900">Order Details</h1>
        </div>
        <button 
          onClick={handlePrint}
          className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform text-white"
        >
          <Download size={20} />
        </button>
      </header>

      {/* Printable Invoice Container */}
      <div className="px-6 mt-6 print:m-0 print:p-0">
        
        {/* Printable Logo Header */}
        <div className="hidden print:flex flex-col items-center justify-center mb-8 pb-6 border-b-2 border-black">
          <div className="w-16 h-16 bg-black text-white rounded-xl flex items-center justify-center font-black text-3xl mb-2">
            A
          </div>
          <h1 className="text-2xl font-black text-black tracking-tight">Amma Pickles</h1>
          <p className="text-sm font-bold text-gray-500">Authentic Recipes</p>
        </div>

        {/* Order Header Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 mb-6 print:shadow-none print:border-none print:p-0 print:mb-8"
        >
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mb-1">Order ID</p>
              <h2 className="text-2xl font-black text-zinc-900">#{order.id}</h2>
            </div>
            <div className={`px-4 py-1.5 rounded-full text-sm font-bold flex items-center gap-1 print:border print:border-black print:bg-white print:text-black ${getStatusColor(order.status)}`}>
              {order.status === 'Pending' && <Clock size={14} className="print:hidden" />}
              {order.status === 'Delivered' && <CheckCircle2 size={14} className="print:hidden" />}
              {order.status}
            </div>
          </div>
          <div className="text-zinc-500 font-medium text-sm">
            Placed on {new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </motion.div>

        {/* Delivery Information */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 space-y-6 mb-6 print:shadow-none print:border-none print:p-0 print:mb-8"
        >
          <h3 className="font-bold text-zinc-900 border-b border-zinc-100 pb-3 print:border-black print:text-lg">Delivery Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 shrink-0 print:hidden">
                <User size={18} />
              </div>
              <div>
                <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Customer</p>
                <p className="font-bold text-zinc-900 text-lg leading-tight">{order.customer?.name || authName || "Customer"}</p>
                <p className="font-semibold text-zinc-500">{order.customer?.phone || authPhone || "Phone not provided"}</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-500 shrink-0 print:hidden">
                <MapPin size={18} />
              </div>
              <div>
                <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Address</p>
                <p className="font-semibold text-zinc-900 leading-snug">{formatAddress(order.delivery_address)}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Order Items */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 mb-6 print:shadow-none print:border-none print:p-0 print:mb-8"
        >
          <h3 className="font-bold text-zinc-900 border-b border-zinc-100 pb-3 mb-4 print:border-black print:text-lg">Order Items</h3>
          
          <div className="space-y-4">
            {order.order_items.map((item: any, idx: number) => (
              <div key={idx} className="flex gap-4 items-center print:border-b print:border-gray-200 print:pb-4">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-zinc-100 shrink-0 print:hidden flex items-center justify-center text-zinc-400">
                  {item.image ? (
                    <Image src={item.image} alt={item.product_name} fill className="object-cover" />
                  ) : (
                    <span>No Img</span>
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-zinc-900">{item.product_name}</h4>
                  <p className="text-xs text-zinc-500 font-semibold">{item.weight}</p>
                  <p className="text-sm font-bold text-zinc-900 mt-1">Qty: {item.quantity}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-zinc-900 text-lg">₹{item.price * item.quantity}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Price Summary & Payment */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 print:grid-cols-2 print:gap-8"
        >
          {/* Payment Info */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 print:shadow-none print:border-none print:p-0">
            <h3 className="font-bold text-zinc-900 border-b border-zinc-100 pb-3 mb-4 print:border-black print:text-lg">Payment Information</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-500 print:hidden">
                  <Wallet size={18} />
                </div>
                <div>
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Method</p>
                  <p className="font-bold text-zinc-900">{order.payment_method}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-400 print:hidden">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Status</p>
                  <p className={`font-bold ${order.payment_method === 'COD' && order.status !== 'Delivered' ? 'text-yellow-600' : 'text-green-600'} print:text-black`}>
                    {order.payment_method === 'COD' && order.status !== 'Delivered' ? 'Pending' : 'Paid'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-zinc-900 text-white rounded-[2rem] p-6 shadow-lg print:bg-white print:text-black print:shadow-none print:border-none print:p-0">
            <h3 className="font-bold border-b border-zinc-800 pb-3 mb-4 print:border-black print:text-lg">Price Summary</h3>
            <div className="space-y-3 mb-4 font-medium text-sm text-zinc-300 print:text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-white print:text-black">₹{order.total_amount}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charges</span>
                <span className="text-white print:text-black">₹0</span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span className="text-white print:text-black">₹0</span>
              </div>
            </div>
            <div className="flex justify-between items-center border-t border-zinc-800 pt-4 print:border-black">
              <span className="font-bold text-lg">Grand Total</span>
              <span className="font-black text-2xl text-[#CCFF00] print:text-black">₹{order.total_amount}</span>
            </div>
          </div>
        </motion.div>

        {/* Delivery Details & Timeline (Hidden in Print) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 mb-8 print:hidden"
        >
          <h3 className="font-bold text-zinc-900 border-b border-zinc-100 pb-3 mb-6">Delivery Timeline</h3>
          
          {driver && (
            <div className="flex items-center gap-4 bg-orange-50 p-4 rounded-2xl mb-6">
              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-orange-500 shrink-0 shadow-sm">
                <Truck size={20} />
              </div>
              <div className="flex-1">
                <p className="text-xs text-orange-500 font-bold uppercase tracking-wider mb-1">Assigned Driver</p>
                <p className="font-bold text-zinc-900 text-lg leading-tight">{driver.name}</p>
                <p className="font-semibold text-zinc-600">{driver.phone}</p>
              </div>
              <a href={`tel:${driver.phone}`} className="w-10 h-10 bg-orange-500 text-white rounded-full flex items-center justify-center shadow-md active:scale-95 transition-transform">
                <Phone size={16} fill="currentColor" />
              </a>
            </div>
          )}

          <div className="relative border-l-2 border-zinc-100 ml-3 space-y-6">
            {timelineSteps.map((step, idx) => {
              const isCompleted = currentStepIndex >= idx;
              const isCurrent = currentStepIndex === idx;
              
              if (isCancelled) return null;

              return (
                <div key={step} className="relative pl-6">
                  <div className={`absolute -left-[9px] top-0.5 w-4 h-4 rounded-full border-4 border-white ${isCompleted ? 'bg-green-500' : 'bg-zinc-200'}`}></div>
                  <p className={`font-bold leading-tight ${isCurrent ? 'text-zinc-900 text-lg' : isCompleted ? 'text-zinc-700' : 'text-zinc-400'}`}>
                    Order {step}
                  </p>
                  {isCurrent && (
                    <p className="text-xs font-semibold text-green-600 mt-1">Currently in this stage.</p>
                  )}
                </div>
              );
            })}
            
            {isCancelled && (
              <div className="relative pl-6">
                <div className="absolute -left-[9px] top-0.5 w-4 h-4 rounded-full border-4 border-white bg-red-500"></div>
                <p className="font-bold text-red-500 text-lg leading-tight">Order Cancelled</p>
                <p className="text-xs font-semibold text-red-400 mt-1">This order has been cancelled.</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Print Footer */}
        <div className="hidden print:block text-center mt-12 pt-8 border-t border-black">
          <p className="font-bold text-lg">Thank you for supporting Amma Pickles</p>
          <p className="text-sm text-gray-500 mt-1">For support, contact +91 98765 43210</p>
        </div>

        {/* Action Buttons (Hidden in Print) */}
        <div className="flex gap-4 print:hidden">
          {!isDelivered && !isCancelled ? (
            <Link 
              href={`/orders/track?id=${order.id}`}
              className="flex-1 bg-zinc-900 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-zinc-800 active:scale-95 transition-all shadow-md"
            >
              Track Order <ArrowRight size={18} />
            </Link>
          ) : (
            <button 
              onClick={handleOrderAgain}
              className="flex-1 bg-[#CCFF00] text-black font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-[#bbf000] active:scale-95 transition-all shadow-md"
            >
              <RotateCcw size={18} /> Order Again
            </button>
          )}
        </div>

      </div>
    </div>
  );
}

export default function OrderDetailsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-zinc-500">Loading Order...</div>}>
      <OrderDetailsContent />
    </Suspense>
  );
}
