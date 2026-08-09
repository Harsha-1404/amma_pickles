"use client";
import { useTenantStore } from "@/lib/tenant-store";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Download, RotateCcw, ArrowRight, User, Phone, MapPin, Truck, CheckCircle2, Clock, Wallet, Mail, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useLiveOrders, useLiveDrivers } from "@/hooks/useRealtime";
import { useAuthStore } from "@/lib/auth-store";
import { useCartStore } from "@/lib/store";
import { formatAddress } from "@/lib/geocoding";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Suspense } from "react";

function OrderDetailsContent() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();
  
  const { orders, loading: ordersLoading } = useLiveOrders();
  const { drivers } = useLiveDrivers();
  const { name: authName, phone: authPhone } = useAuthStore();
  const { addItem } = useCartStore();
  
  const [isClient, setIsClient] = useState(false);
  const [events, setEvents] = useState<any[]>([]);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const order = orders.find((o: any) => o.id === id);

  useEffect(() => {
    if (order?.id) {
      supabase.from('order_events').select('*').eq('order_id', order.id).order('created_at', { ascending: true })
        .then(({ data }) => {
          if (data) setEvents(data);
        });
    }
  }, [order?.id]);

  if (!isClient) return null;

  if (ordersLoading) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6">
        <div className="w-full max-w-2xl mx-auto flex flex-col gap-4 mt-8">
          <div className="animate-pulse bg-white/80 h-32 w-full rounded-2xl"></div>
          <div className="animate-pulse bg-white/80 h-16 w-full rounded-2xl"></div>
          <div className="animate-pulse bg-white/80 h-64 w-full rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6">
        <h2 className="text-2xl font-black text-black mb-2">Order Not Found</h2>
        <p className="text-black mb-6">We couldn't find the details for this order.</p>
        <button onClick={() => router.back()} className="px-6 py-3 bg-black text-white rounded-xl font-bold">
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

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      
      if (isMobile) {
        const html2pdf = (await import('html2pdf.js')).default;
        const { Share } = await import('@capacitor/share');
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        
        const element = document.getElementById('invoice-content');
        if (!element) return;
        
        const opt: any = {
          margin:       0.2,
          filename:     `Invoice_${order.id.slice(0, 8)}.pdf`,
          image:        { type: 'jpeg', quality: 0.98 },
          html2canvas:  { scale: 2, useCORS: true },
          jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        
        // Generate PDF as base64 string
        const pdfBase64 = await html2pdf().set(opt).from(element).outputPdf('datauristring');
        const base64Data = pdfBase64.split(',')[1];
        
        // Save to native filesystem cache
        const savedFile = await Filesystem.writeFile({
          path: opt.filename,
          data: base64Data,
          directory: Directory.Cache
        });
        
        // Share native file URL (this triggers Android Print Spooler / Share Menu correctly)
        await Share.share({
          title: 'Invoice',
          url: savedFile.uri,
        });
      } else {
        setTimeout(() => window.print(), 100);
      }
    } catch (err: any) {
      toast.error('Failed to generate PDF. Please try again.');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F1E8] font-sans print:bg-white pb-24 text-black">
      <header className="px-6 pt-12 pb-6 max-w-4xl mx-auto flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform">
            <ChevronLeft size={24} className="text-black" />
          </button>
          <h1 className="text-2xl font-black text-black">Order #{order.id.slice(0,6).toUpperCase()}</h1>
        </div>
        <button 
          onClick={handlePrint} 
          disabled={isPrinting}
          className="px-5 py-2.5 rounded-full bg-black text-white font-bold flex items-center gap-2 shadow-sm hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPrinting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />} 
          {isPrinting ? 'Preparing...' : 'Print Invoice'}
        </button>
      </header>

      <div id="invoice-content" className="max-w-4xl mx-auto bg-white md:rounded-[2rem] shadow-xl overflow-hidden print:shadow-none print:rounded-none">
        
        <div className="p-6 md:p-12 print:p-8">
          
          {/* 1. Header (Compact) */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-black print:border-black pb-8 mb-8 gap-6">
            <div className="flex flex-col">
              {tenantProfile?.logo_url ? (
                <img src={tenantProfile.logo_url} style={{ filter: 'grayscale(100%)' }} alt="Logo" className="h-16 w-auto object-contain mb-4" />
              ) : (
                <div className="w-16 h-16 bg-black text-white rounded-[1rem] flex items-center justify-center font-black text-3xl mb-4 print:bg-black" style={{ backgroundColor: '#000000' }}>
                  {tenantProfile?.name?.charAt(0) || "S"}
                </div>
              )}
              <h1 className="text-2xl font-black text-black tracking-tight">{tenantProfile?.name || "Store"}</h1>
              <p className="text-xs font-bold text-black uppercase tracking-widest print:text-black">{tenantProfile?.address ? "Registered Business" : "Premium Quality Foods"}</p>
            </div>
            
            <div className="w-full md:w-auto bg-white rounded-2xl p-6 border border-black print:border-none print:bg-transparent print:p-0 text-left md:text-right">
              <h2 className="text-sm font-black text-black tracking-widest uppercase mb-4 print:hidden">Invoice Details</h2>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-x-8 gap-y-2 text-sm">
                <div className="flex md:justify-end justify-between items-center gap-4">
                  <span className="text-black font-medium print:text-black">Invoice No:</span>
                  <span className="font-bold text-black">INV-2026-{order.id.slice(0,6).toUpperCase()}</span>
                </div>
                <div className="flex md:justify-end justify-between items-center gap-4">
                  <span className="text-black font-medium print:text-black">Order Date:</span>
                  <span className="font-bold text-black">{new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="flex md:justify-end justify-between items-center gap-4">
                  <span className="text-black font-medium print:text-black">Status:</span>
                  <span className={`font-black ${order.status === 'Delivered' ? 'text-black' : order.status === 'Cancelled' ? 'text-black' : 'text-black'} print:text-black`}>{order.status}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Customer & Delivery side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div>
              <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-3 border-b border-black print:border-black pb-2 print:text-black">Billed To</h3>
              <p className="font-black text-black text-lg mb-1">{order.customer?.name || authName || "Customer"}</p>
              <p className="text-black font-medium text-sm">{order.customer?.phone || authPhone || "Phone not provided"}</p>
              {order.customer?.email && <p className="text-black font-medium text-sm">{order.customer.email}</p>}
            </div>
            <div>
              <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-3 border-b border-black print:border-black pb-2 print:text-black">Shipped To</h3>
              <p className="text-black font-medium text-sm leading-relaxed max-w-[250px]">
                {formatAddress(order.delivery_address)}
              </p>
            </div>
          </div>

          {/* 4. Order Items Table */}
          <div className="mb-10 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b-2 border-black print:border-black">
                  <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest print:text-black">Product</th>
                  <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest text-center w-24 print:text-black">Qty</th>
                  <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest text-right w-32 print:text-black">Unit Price</th>
                  <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest text-right w-32 print:text-black">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 print:divide-zinc-300">
                {order.order_items.map((item: any, idx: number) => (
                  <tr key={idx} className="group hover:bg-white transition-colors print:hover:bg-transparent">
                    <td className="py-4 px-2">
                      <div className="flex items-center gap-4">
                        {item.image && (
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-white relative shrink-0 print:hidden border border-black">
                            <Image src={item.image} style={{ filter: 'grayscale(100%)' }} alt={item.product_name} fill className="object-cover" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-black">{item.product_name}</p>
                          <p className="text-xs text-black font-medium">{item.weight}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-2 text-center font-bold text-black">{item.quantity}</td>
                    <td className="py-4 px-2 text-right font-medium text-black">₹{item.price}</td>
                    <td className="py-4 px-2 text-right font-black text-black">₹{item.price * item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 5 & 6. Price Summary and Payment side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
            
            {/* 6. Payment Information */}
            <div className="order-2 md:order-1">
              <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4 border-b border-black print:border-black pb-2 print:text-black">Payment Details</h3>
              <div className="bg-white rounded-2xl p-5 border border-black print:border-none print:p-0 print:bg-transparent">
                <div className="flex flex-col gap-4">
                  <div>
                    <p className="text-[10px] text-black font-bold uppercase tracking-wider mb-1 print:text-black">Status</p>
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-black tracking-widest uppercase
                      ${order.payment_method === 'COD' && order.status !== 'Delivered' 
                        ? 'bg-white text-black border border-black' 
                        : 'bg-white text-black border border-black'}
                      print:border-none print:px-0 print:text-black print:bg-transparent
                    `}>
                      <div className={`w-2 h-2 rounded-full print:bg-white ${order.payment_method === 'COD' && order.status !== 'Delivered' ? 'bg-[#eab308]' : 'bg-[#22c55e]'}`} />
                      {order.payment_method === 'COD' && order.status !== 'Delivered' ? 'PENDING' : 'PAID'}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] text-black font-bold uppercase tracking-wider mb-1 print:text-black">Method</p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-black text-black text-sm font-bold shadow-sm print:shadow-none print:border-none print:px-0 print:bg-transparent">
                      <Wallet size={14} className="text-black print:hidden" />
                      {order.payment_method}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Price Summary */}
            <div className="order-1 md:order-2 text-right">
              <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4 border-b border-black print:border-black pb-2 print:text-black">Summary</h3>
              <div className="space-y-3 mb-4 text-sm">
                <div className="flex justify-between items-center text-black font-medium">
                  <span>Subtotal</span>
                  <span>₹{order.total_amount}</span>
                </div>
                <div className="flex justify-between items-center text-black font-medium">
                  <span>Discount</span>
                  <span>₹0</span>
                </div>
                <div className="flex justify-between items-center text-black font-medium">
                  <span>Delivery</span>
                  <span>₹0</span>
                </div>
              </div>
              <div className="flex justify-between items-center border-t-2 border-black print:border-black pt-4 pb-2">
                <span className="font-black text-black uppercase tracking-widest">Grand Total</span>
                <span className="font-black text-3xl text-black print:text-black">₹{order.total_amount}</span>
              </div>
              <p className="text-[10px] font-medium text-black text-right uppercase tracking-widest mt-2 print:text-black">All prices include applicable taxes</p>
            </div>
          </div>

          {/* 7. Timeline (Hidden in Print) */}
          <div className="mb-12 print:hidden">
            <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4 border-b border-black pb-2">Order Timeline</h3>
            <div className="bg-white rounded-2xl p-6 border border-black">
               {events.length > 0 ? (
                 <div className="space-y-4">
                   {events.map((evt, i) => (
                     <div key={i} className="flex gap-4">
                       <div className="w-6 flex flex-col items-center">
                         <div className="w-5 h-5 rounded-full bg-[#22c55e] flex items-center justify-center shrink-0 shadow-sm border-2 border-white">
                            <CheckCircle2 size={12} className="text-white" />
                         </div>
                         {i !== events.length - 1 && <div className="w-0.5 h-full bg-[#bbf7d0] mt-1 rounded-full"></div>}
                       </div>
                       <div className="pb-4">
                         <p className="font-bold text-black leading-none">{evt.event_type}</p>
                         <p className="text-xs text-black font-medium mt-1">
                           {new Date(evt.created_at).toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true, month: 'short', day: 'numeric' })}
                         </p>
                       </div>
                     </div>
                   ))}
                 </div>
               ) : (
                 <p className="text-sm text-black font-medium italic">Tracking information will appear here shortly.</p>
               )}
            </div>
          </div>

          {/* 8. Footer */}
          <div className="border-t-2 border-black print:border-black pt-8 mt-8 flex flex-col items-center justify-center text-center">
            <h4 className="font-black text-black text-lg mb-1">Thank you for your order!</h4>
            <p className="text-sm font-medium text-black mb-6 max-w-sm print:text-black">We appreciate your support. If you have any questions about your order, please contact us.</p>
            
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-bold text-black print:text-black uppercase tracking-widest">
              {tenantProfile?.support_email && (
                 <span className="flex items-center gap-1"><Mail size={12}/> {tenantProfile.support_email}</span>
              )}
              {tenantProfile?.support_phone && (
                 <span className="flex items-center gap-1"><Phone size={12}/> {tenantProfile.support_phone}</span>
              )}
              {tenantProfile?.address && (
                 <span className="flex items-center gap-1"><MapPin size={12}/> {tenantProfile.address.split(',')[0]}</span>
              )}
            </div>
          </div>

        </div>

        {/* Screen only action buttons */}
        <div className="bg-black p-4 md:p-6 flex flex-col sm:flex-row gap-4 print:hidden">
          {!isDelivered && !isCancelled ? (
            <Link 
              href={`/orders/track?id=${order.id}`}
              className="flex-1 bg-[#27272a] text-white border border-[#3f3f46] font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-[#3f3f46] active:scale-95 transition-all shadow-md"
            >
              Track Order <ArrowRight size={18} />
            </Link>
          ) : (
            <button 
              onClick={handleOrderAgain}
              className="flex-1 bg-white text-black font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-white active:scale-95 transition-all shadow-md"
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
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-black">Loading Order...</div>}>
      <OrderDetailsContent />
    </Suspense>
  );
}
