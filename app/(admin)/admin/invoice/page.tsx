"use client";
import { useTenantStore } from "@/lib/tenant-store";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Download, CheckCircle2, Phone, MapPin, Wallet, Mail, X } from "lucide-react";
import Image from "next/image";
import { useLiveOrders, useLiveDrivers } from "@/hooks/useRealtime";
import { formatAddress } from "@/lib/geocoding";
import { supabase } from "@/lib/supabase";
import { Suspense } from "react";

function AdminInvoiceContent() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const router = useRouter();

  const { orders } = useLiveOrders();
  const [events, setEvents] = useState<any[]>([]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => { setIsClient(true); }, []);

  const order = orders.find((o: any) => o.id === id);

  useEffect(() => {
    if (order?.id) {
      supabase
        .from('order_events')
        .select('*')
        .eq('order_id', order.id)
        .order('created_at', { ascending: true })
        .then(({ data }) => { if (data) setEvents(data); });
    }
  }, [order?.id]);

  if (!isClient) return null;

  if (!order) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center font-sans">
        <p className="text-zinc-500 font-medium">Loading invoice...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 font-sans print:bg-white pb-24 text-zinc-900">
      {/* Toolbar (screen only) */}
      <div className="px-6 py-4 max-w-4xl mx-auto flex items-center justify-between print:hidden">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm font-bold text-zinc-600 hover:text-zinc-900 transition-colors"
        >
          <X size={18} /> Close
        </button>
        <button
          onClick={() => window.print()}
          className="px-5 py-2.5 rounded-full bg-zinc-900 text-white font-bold flex items-center gap-2 shadow-sm hover:scale-105 active:scale-95 transition-transform"
        >
          <Download size={18} /> Print / Save PDF
        </button>
      </div>

      {/* Invoice Sheet */}
      <div className="max-w-4xl mx-auto bg-white md:rounded-[2rem] shadow-xl overflow-hidden print:shadow-none print:rounded-none">
        <div className="p-6 md:p-12 print:p-8">

          {/* 1. Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-zinc-100 print:border-black pb-8 mb-8 gap-6">
            <div className="flex flex-col">
              {tenantProfile?.logo_url ? (
                <img src={tenantProfile.logo_url} alt="Logo" className="h-16 w-auto object-contain mb-4" />
              ) : (
                <div
                  className="w-16 h-16 text-white rounded-[1rem] flex items-center justify-center font-black text-3xl mb-4"
                  style={{ backgroundColor: tenantProfile?.theme_color || '#18181b' }}
                >
                  {tenantProfile?.name?.charAt(0) || "S"}
                </div>
              )}
              <h1 className="text-2xl font-black text-zinc-900 tracking-tight">{tenantProfile?.name || "Store"}</h1>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">INVOICE</p>
            </div>

            <div className="w-full md:w-auto bg-zinc-50 rounded-2xl p-6 border border-zinc-100 print:border-none print:bg-transparent print:p-0 text-left md:text-right">
              <div className="grid grid-cols-2 md:grid-cols-1 gap-x-8 gap-y-2 text-sm">
                <div className="flex md:justify-end justify-between items-center gap-4">
                  <span className="text-zinc-500 font-medium">Invoice No:</span>
                  <span className="font-bold text-zinc-900">INV-2026-{order.id.slice(0, 6).toUpperCase()}</span>
                </div>
                <div className="flex md:justify-end justify-between items-center gap-4">
                  <span className="text-zinc-500 font-medium">Order Date:</span>
                  <span className="font-bold text-zinc-900">
                    {new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <div className="flex md:justify-end justify-between items-center gap-4">
                  <span className="text-zinc-500 font-medium">Status:</span>
                  <span className={`font-black ${order.status === 'Delivered' ? 'text-green-600' : order.status === 'Cancelled' ? 'text-red-600' : 'text-blue-600'} print:text-black`}>
                    {order.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Billed To / Shipped To */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <div>
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3 border-b border-zinc-100 print:border-black pb-2">Billed To</h3>
              <p className="font-black text-zinc-900 text-lg mb-1">{order.customer?.name || "Customer"}</p>
              <p className="text-zinc-600 font-medium text-sm">{order.customer?.phone || "—"}</p>
              {order.customer?.email && <p className="text-zinc-600 font-medium text-sm">{order.customer.email}</p>}
            </div>
            <div>
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3 border-b border-zinc-100 print:border-black pb-2">Shipped To</h3>
              <p className="text-zinc-800 font-medium text-sm leading-relaxed max-w-[250px]">
                {formatAddress(order.delivery_address)}
              </p>
            </div>
          </div>

          {/* 3. Items Table */}
          <div className="mb-10 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b-2 border-zinc-900 print:border-black">
                  <th className="py-3 px-2 text-xs font-bold text-zinc-500 uppercase tracking-widest">Product</th>
                  <th className="py-3 px-2 text-xs font-bold text-zinc-500 uppercase tracking-widest text-center w-24">Qty</th>
                  <th className="py-3 px-2 text-xs font-bold text-zinc-500 uppercase tracking-widest text-right w-32">Unit Price</th>
                  <th className="py-3 px-2 text-xs font-bold text-zinc-500 uppercase tracking-widest text-right w-32">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 print:divide-zinc-300">
                {order.order_items.map((item: any, idx: number) => (
                  <tr key={idx} className="hover:bg-zinc-50 transition-colors print:hover:bg-transparent">
                    <td className="py-4 px-2">
                      <div className="flex items-center gap-4">
                        {item.image && (
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 relative shrink-0 print:hidden border border-zinc-200">
                            <Image src={item.image} alt={item.product_name} fill className="object-cover" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-zinc-900">{item.product_name}</p>
                          <p className="text-xs text-zinc-500 font-medium">{item.weight}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-2 text-center font-bold text-zinc-700">{item.quantity}</td>
                    <td className="py-4 px-2 text-right font-medium text-zinc-600">₹{item.price}</td>
                    <td className="py-4 px-2 text-right font-black text-zinc-900">₹{item.price * item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 4. Payment + Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
            <div className="order-2 md:order-1">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4 border-b border-zinc-100 print:border-black pb-2">Payment Details</h3>
              <div className="bg-zinc-50 rounded-2xl p-5 border border-zinc-100 print:border-none print:p-0 print:bg-transparent">
                <div className="flex flex-col gap-4">
                  <div>
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Status</p>
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-black tracking-widest uppercase
                      ${order.payment_method === 'COD' && order.status !== 'Delivered'
                        ? 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                        : 'bg-green-100 text-green-700 border border-green-200'}
                      print:border-none print:px-0 print:text-zinc-900 print:bg-transparent
                    `}>
                      <div className={`w-2 h-2 rounded-full ${order.payment_method === 'COD' && order.status !== 'Delivered' ? 'bg-yellow-500' : 'bg-green-500'} print:bg-zinc-400`} />
                      {order.payment_method === 'COD' && order.status !== 'Delivered' ? 'PENDING' : 'PAID'}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mb-1">Method</p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-zinc-200 text-zinc-800 text-sm font-bold shadow-sm print:shadow-none print:border-none print:px-0 print:bg-transparent">
                      <Wallet size={14} className="text-zinc-400 print:hidden" />
                      {order.payment_method}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 md:order-2 text-right">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4 border-b border-zinc-100 print:border-black pb-2">Summary</h3>
              <div className="space-y-3 mb-4 text-sm">
                <div className="flex justify-between items-center text-zinc-600 font-medium">
                  <span>Subtotal</span>
                  <span>₹{(order.total_amount - (order.delivery_fee || 0))}</span>
                </div>
                <div className="flex justify-between items-center text-zinc-600 font-medium">
                  <span>Discount</span>
                  <span>₹0</span>
                </div>
                <div className="flex justify-between items-center text-zinc-600 font-medium">
                  <span>Delivery Fee</span>
                  <span>₹{order.delivery_fee || 0}</span>
                </div>
              </div>
              <div className="flex justify-between items-center border-t-2 border-zinc-900 print:border-black pt-4 pb-2">
                <span className="font-black text-zinc-900 uppercase tracking-widest">Grand Total</span>
                <span className="font-black text-3xl text-zinc-900">₹{order.total_amount}</span>
              </div>
              <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-widest mt-2">All prices include applicable taxes</p>
            </div>
          </div>

          {/* 5. Timeline */}
          {events.length > 0 && (
            <div className="mb-12">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4 border-b border-zinc-100 print:border-black pb-2">Order Timeline</h3>
              <div className="bg-zinc-50 rounded-2xl p-6 border border-zinc-100 print:bg-transparent print:border-none print:p-0">
                <div className="space-y-4">
                  {events.map((evt, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-6 flex flex-col items-center">
                        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center shrink-0 shadow-sm border-2 border-white print:border-zinc-300">
                          <CheckCircle2 size={12} className="text-white" />
                        </div>
                        {i !== events.length - 1 && <div className="w-0.5 h-full bg-green-200 mt-1 rounded-full print:bg-zinc-300"></div>}
                      </div>
                      <div className="pb-4">
                        <p className="font-bold text-zinc-900 leading-none">{evt.event_type}</p>
                        <p className="text-xs text-zinc-500 font-medium mt-1">
                          {new Date(evt.created_at).toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true, month: 'short', day: 'numeric' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. Footer */}
          <div className="border-t-2 border-zinc-100 print:border-black pt-8 mt-8 flex flex-col items-center justify-center text-center">
            <h4 className="font-black text-zinc-900 text-lg mb-1">Thank you for your order!</h4>
            <p className="text-sm font-medium text-zinc-500 mb-6 max-w-sm">We appreciate your support. If you have any questions about your order, please contact us.</p>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-bold text-zinc-400 print:text-zinc-700 uppercase tracking-widest">
              {tenantProfile?.support_email && <span className="flex items-center gap-1"><Mail size={12} /> {tenantProfile.support_email}</span>}
              {tenantProfile?.support_phone && <span className="flex items-center gap-1"><Phone size={12} /> {tenantProfile.support_phone}</span>}
              {tenantProfile?.address && <span className="flex items-center gap-1"><MapPin size={12} /> {tenantProfile.address.split(',')[0]}</span>}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function AdminInvoicePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-zinc-500">Loading Invoice...</div>}>
      <AdminInvoiceContent />
    </Suspense>
  );
}
