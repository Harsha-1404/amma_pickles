import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MapPin, User, Phone, Mail, Package, Bike, CreditCard, Clock, Calendar, CheckCircle2, AlertCircle, ReceiptText, Truck, ChevronDown, ChevronRight, Download, Wallet, Loader2 } from "lucide-react";
import { fetchOrderEvents } from "@/lib/db";
import { supabase } from "@/lib/supabase";
import { useTenantStore } from "@/lib/tenant-store";
import { formatAddress } from "@/lib/geocoding";
import { toast } from "sonner";

type OrderDrawerProps = {
  order: any;
  customer: any;
  driver: any;
  drivers?: any[];
  allOrders: any[];
  customers: any[];
  onClose: () => void;
  onStatusChange?: (id: string, newStatus: string, driverId?: string) => void;
  onCancel?: (id: string, reason: string) => void;
};

const statusColors: Record<string, string> = {
  "Pending": "bg-amber-100 text-amber-800 border-amber-200",
  "Confirmed": "bg-blue-100 text-blue-800 border-blue-200",
  "Assigned": "bg-indigo-100 text-indigo-800 border-indigo-200",
  "Picked Up": "bg-purple-100 text-purple-800 border-purple-200",
  "Delivered": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Cancelled": "bg-red-100 text-red-800 border-red-200",
};

export default function OrderDrawer({ order, customer, driver, drivers = [], onClose, onStatusChange, onCancel }: OrderDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const tenantProfile = useTenantStore((state) => state.profile);

  // Modal States
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("customer_request");
  const [showInvoice, setShowInvoice] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  
  // Realtime Events
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    if (!order) return;
    fetchOrderEvents(order.id).then(setEvents).catch(console.error);

    const channel = supabase.channel(`public:order_events:${order.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_events', filter: `order_id=eq.${order.id}` }, (payload) => {
        setEvents((prev) => [...prev, payload.new]);
      }).subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [order?.id]);

  // Focus trap & Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showInvoice) { setShowInvoice(false); return; }
        if (showDriverModal) setShowDriverModal(false);
        else if (showCancelDialog) setShowCancelDialog(false);
        else onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [onClose, showDriverModal, showCancelDialog, showInvoice]);

  if (!order) return null;

  const handlePrint = () => {
    setShowInvoice(true);
  };

  const handlePrintNow = async () => {
    setIsPrinting(true);
    try {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      
      if (isMobile) {
        const html2pdf = (await import('html2pdf.js')).default;
        const { Share } = await import('@capacitor/share');
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        
        const element = document.getElementById('admin-invoice-content');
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

  const availableDrivers = drivers.filter(d => d.approval_status === "Approved" && d.online_status === "Online");

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-[200] flex justify-end print:hidden">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            ref={drawerRef}
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300, mass: 0.8 }}
            className="relative w-full md:w-[600px] h-screen bg-[#FAFAFA] md:rounded-l-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="sticky top-0 z-20 bg-white border-b border-black/60 px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-xl font-bold text-black tracking-tight">Order #{order.id.slice(0, 8).toUpperCase()}</h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusColors[order.status] || "bg-white text-black"}`}>
                    {order.status}
                  </span>
                </div>
                <p className="text-sm text-black font-medium flex items-center gap-2">
                  <Calendar size={14} /> {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
              <button onClick={onClose} className="p-2 text-black hover:text-black hover:bg-white rounded-full transition-colors active:scale-95">
                <X size={24} />
              </button>
            </header>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <section className="bg-white rounded-2xl p-5 border border-black/60 shadow-sm flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-4 flex items-center gap-2">
                    <User size={16} className="text-black" /> Customer
                  </h3>
                  {customer ? (
                    <div className="space-y-2">
                      <p className="font-bold text-black">{customer.name}</p>
                      <p className="text-sm text-black flex items-center gap-2"><Phone size={14} className="text-black"/> {customer.phone}</p>
                    </div>
                  ) : <p className="text-sm text-black">Customer details unavailable</p>}
                </div>
                <div className="w-px bg-white hidden md:block"></div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-4 flex items-center gap-2">
                    <MapPin size={16} className="text-black" /> Delivery
                  </h3>
                  <p className="text-sm text-black leading-relaxed font-medium">
                    {order.delivery_address?.street}, {order.delivery_address?.city} {order.delivery_address?.zip}
                  </p>
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-black/60 shadow-sm">
                <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Package size={16} className="text-black" /> Ordered Items
                </h3>
                <div className="space-y-4">
                  {(order.order_items || []).map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center py-2 border-b border-[#fafafa] last:border-0 last:pb-0">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center font-bold text-black">{item.quantity}x</div>
                        <div>
                          <p className="font-bold text-black">{item.product_name}</p>
                          <p className="text-xs text-black font-medium">₹{item.price} each</p>
                        </div>
                      </div>
                      <p className="font-bold text-black">₹{item.price * item.quantity}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-black/60 shadow-sm">
                <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-4 flex items-center gap-2">
                  <CreditCard size={16} className="text-black" /> Payment
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm text-black font-medium"><span>Subtotal</span><span>₹{order.total_amount - (order.delivery_fee || 0)}</span></div>
                  <div className="flex justify-between text-sm text-black font-medium"><span>Delivery Fee</span><span>₹{order.delivery_fee || 0}</span></div>
                  <div className="pt-3 border-t border-black flex justify-between font-black text-lg text-black"><span>Total</span><span>₹{order.total_amount}</span></div>
                  <div className="mt-4 pt-4 border-t border-black flex items-center justify-between">
                    <span className="text-sm font-bold text-black">Method</span>
                    <span className={`px-3 py-1 rounded-lg text-xs font-bold ${order.payment_method === 'COD' ? 'bg-orange-100 text-orange-800' : 'bg-emerald-100 text-emerald-800'}`}>{order.payment_method || 'Online'}</span>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
                <section className="bg-white rounded-2xl p-5 border border-black/60 shadow-sm">
                  <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Clock size={16} className="text-black" /> Timeline
                  </h3>
                  <div className="space-y-4">
                    {events.length === 0 ? (
                      <p className="text-sm text-black font-medium py-4 text-center">Loading events...</p>
                    ) : events.map((evt, idx) => (
                      <div key={evt.id || idx} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-3 h-3 rounded-full bg-brand mt-1"></div>
                          {idx !== events.length - 1 && <div className="w-0.5 h-full bg-brand/50 my-1"></div>}
                        </div>
                        <div className="pb-4">
                          <p className="text-sm font-bold text-black">{evt.event_type}</p>
                          {evt.description && <p className="text-xs text-black mt-0.5">{evt.description}</p>}
                          <p className="text-[10px] text-black font-medium mt-1 uppercase tracking-wider">{new Date(evt.created_at).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="bg-white rounded-2xl p-5 border border-black/60 shadow-sm h-fit">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-black uppercase tracking-wider flex items-center gap-2">
                      <Bike size={16} className="text-black" /> Driver
                    </h3>
                    <button 
                      onClick={() => setShowDriverModal(true)}
                      disabled={order.status === "Cancelled" || order.status === "Delivered"}
                      className="text-xs font-bold text-black bg-blue-50 px-2 py-1 rounded-md hover:bg-blue-100 disabled:opacity-50"
                    >
                      Assign
                    </button>
                  </div>
                  {driver ? (
                    <div className="space-y-3">
                      <p className="font-bold text-black">{driver.name}</p>
                      <p className="text-sm text-black flex items-center gap-2"><Phone size={14} className="text-black"/> {driver.phone}</p>
                    </div>
                  ) : <div className="text-black text-sm font-medium text-center py-4">No driver assigned</div>}
                </section>
              </div>
            </div>

            {/* Footer Actions */}
            <footer className="sticky bottom-0 bg-white border-t border-black/60 p-4 shrink-0 space-y-3">
              <div className="flex items-center gap-3">
                {order.status === "Pending" ? (
                  <button 
                    onClick={() => onStatusChange?.(order.id, "Confirmed")}
                    className="flex-1 bg-brand text-white font-bold py-3 rounded-xl hover:bg-[#E5484D] active:scale-95 transition-all flex justify-center items-center gap-2"
                  >
                    <CheckCircle2 size={18} /> Accept Order
                  </button>
                ) : order.status === "Confirmed" ? (
                  <button 
                    onClick={() => setShowDriverModal(true)}
                    className="flex-1 bg-[#2563eb] text-white font-bold py-3 rounded-xl hover:bg-blue-700 active:scale-95 transition-all flex justify-center items-center gap-2"
                  >
                    <Bike size={18} /> Assign Driver
                  </button>
                ) : null}

                <button 
                  onClick={handlePrint}
                  className={`${["Pending", "Confirmed"].includes(order.status) ? "flex-1" : "w-full"} bg-white border-2 border-black text-black font-bold py-3 rounded-xl hover:bg-white active:scale-95 transition-all flex justify-center items-center gap-2`}
                >
                  <ReceiptText size={18} /> Print Invoice
                </button>
              </div>
              
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowCancelDialog(true)}
                  disabled={order.status === "Cancelled" || order.status === "Delivered"}
                  className="flex-1 text-[#ef4444] font-bold py-2 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 text-sm"
                >
                  Cancel Order
                </button>
                <div className="flex-1 text-center" title="Coming Soon">
                  <span className="text-black font-bold text-sm cursor-not-allowed">Refund (Soon)</span>
                </div>
              </div>
            </footer>
          </motion.div>
        </div>
      </AnimatePresence>

      {/* Driver Modal */}
      <AnimatePresence>
        {showDriverModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 print:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDriverModal(false)} />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-black">Assign Driver</h3>
                <button onClick={() => setShowDriverModal(false)} className="p-2 bg-white rounded-full hover:bg-white"><X size={18}/></button>
              </div>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                {availableDrivers.length === 0 ? (
                  <p className="text-black text-center py-6 font-medium">No drivers are currently online.</p>
                ) : (
                  availableDrivers.map(d => (
                    <button 
                      key={d.id}
                      onClick={() => {
                        onStatusChange?.(order.id, "Assigned", d.id);
                        setShowDriverModal(false);
                      }}
                      className="w-full text-left p-4 rounded-xl border border-black hover:border-brand hover:bg-brand/5 transition-all flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-black">{d.name}</p>
                        <p className="text-xs font-medium text-[#059669] flex items-center gap-1 mt-1"><span className="w-1.5 h-1.5 rounded-full bg-[#10b981]"></span> Online</p>
                      </div>
                      <ChevronRight size={18} className="text-black" />
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Dialog */}
      <AnimatePresence>
        {showCancelDialog && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 print:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCancelDialog(false)} />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="relative w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl">
              <h3 className="text-xl font-bold text-black mb-2">Cancel Order?</h3>
              <p className="text-black text-sm mb-4">Are you sure you want to cancel this order? This action cannot be undone.</p>
              
              <div className="space-y-2 mb-6">
                <label className="text-xs font-bold text-black uppercase">Reason</label>
                <select value={cancelReason} onChange={e => setCancelReason(e.target.value)} className="w-full bg-white border border-black rounded-xl p-3 text-sm font-medium outline-none">
                  <option value="customer_request">Customer Requested</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="payment_failed">Payment Failed</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowCancelDialog(false)} className="flex-1 py-3 rounded-xl font-bold text-black bg-white hover:bg-white transition-colors">Abort</button>
                <button 
                  onClick={() => {
                    onCancel?.(order.id, cancelReason);
                    setShowCancelDialog(false);
                  }} 
                  className="flex-1 py-3 rounded-xl font-bold text-white bg-[#ef4444] hover:bg-[#dc2626] transition-colors"
                >
                  Confirm Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice Overlay - Renders INSIDE admin session, no auth redirect */}
      <AnimatePresence>
        {showInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[400] bg-white overflow-y-auto print:bg-white"
          >
            {/* Toolbar - hidden on print */}
            <div className="sticky top-0 z-10 bg-white border-b border-black px-6 py-3 flex items-center justify-between shadow-sm print:hidden">
              <button
                onClick={() => setShowInvoice(false)}
                className="flex items-center gap-2 text-sm font-bold text-black hover:text-black transition-colors"
              >
                <X size={18} /> Close Invoice
              </button>
              <button
                onClick={handlePrintNow}
                disabled={isPrinting}
                className="px-5 py-2 rounded-full bg-black text-white font-bold flex items-center gap-2 text-sm shadow-sm hover:bg-[#3f3f46] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPrinting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} 
                {isPrinting ? 'Preparing...' : 'Print / Save PDF'}
              </button>
            </div>

            {/* Invoice Sheet */}
            <div id="admin-invoice-content" className="max-w-4xl mx-auto my-6 bg-white rounded-2xl shadow-xl overflow-hidden print:shadow-none print:rounded-none print:my-0 print:max-w-none">
              <div className="p-8 md:p-12 print:p-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-black print:border-black pb-8 mb-8 gap-6">
                  <div className="flex flex-col">
                    {tenantProfile?.logo_url ? (
                      <img src={tenantProfile.logo_url} style={{ filter: 'grayscale(100%)' }} alt="Logo" className="h-14 w-auto object-contain mb-3" />
                    ) : (
                      <div
                        className="w-14 h-14 text-white rounded-xl flex items-center justify-center font-black text-2xl mb-3"
                        style={{ backgroundColor: '#000000' }}
                      >
                        {tenantProfile?.name?.charAt(0) || "S"}
                      </div>
                    )}
                    <h1 className="text-2xl font-black text-black tracking-tight">{tenantProfile?.name || "Store"}</h1>
                    <p className="text-xs font-bold text-black uppercase tracking-widest">INVOICE</p>
                  </div>
                  <div className="w-full md:w-auto bg-white rounded-2xl p-5 border border-black print:border-none print:bg-transparent print:p-0 text-left md:text-right">
                    <div className="grid grid-cols-2 md:grid-cols-1 gap-x-8 gap-y-2 text-sm">
                      <div className="flex md:justify-end justify-between items-center gap-4">
                        <span className="text-black font-medium">Invoice No:</span>
                        <span className="font-bold text-black">INV-2026-{order.id.slice(0, 6).toUpperCase()}</span>
                      </div>
                      <div className="flex md:justify-end justify-between items-center gap-4">
                        <span className="text-black font-medium">Date:</span>
                        <span className="font-bold text-black">{new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                      <div className="flex md:justify-end justify-between items-center gap-4">
                        <span className="text-black font-medium">Status:</span>
                        <span className={`font-black ${ order.status === 'Delivered' ? 'text-black' : order.status === 'Cancelled' ? 'text-black' : 'text-black' } print:text-black`}>{order.status}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Billed To / Shipped To */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                  <div>
                    <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-3 border-b border-black print:border-black pb-2">Billed To</h3>
                    <p className="font-black text-black text-lg mb-1">{customer?.name || "Customer"}</p>
                    <p className="text-black font-medium text-sm">{customer?.phone || "—"}</p>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-3 border-b border-black print:border-black pb-2">Shipped To</h3>
                    <p className="text-black font-medium text-sm leading-relaxed">{formatAddress(order.delivery_address)}</p>
                  </div>
                </div>

                {/* Items Table */}
                <div className="mb-10 overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="border-b-2 border-black print:border-black">
                        <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest">Product</th>
                        <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest text-center w-24">Qty</th>
                        <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest text-right w-32">Unit Price</th>
                        <th className="py-3 px-2 text-xs font-bold text-black uppercase tracking-widest text-right w-32">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 print:divide-zinc-300">
                      {(order.order_items || []).map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-white transition-colors print:hover:bg-transparent">
                          <td className="py-4 px-2">
                            <p className="font-bold text-black">{item.product_name}</p>
                            <p className="text-xs text-black font-medium">{item.weight}</p>
                          </td>
                          <td className="py-4 px-2 text-center font-bold text-black">{item.quantity}</td>
                          <td className="py-4 px-2 text-right font-medium text-black">₹{item.price}</td>
                          <td className="py-4 px-2 text-right font-black text-black">₹{item.price * item.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Payment + Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
                  <div className="order-2 md:order-1">
                    <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4 border-b border-black print:border-black pb-2">Payment</h3>
                    <div className="flex flex-col gap-3">
                      <div>
                        <p className="text-[10px] text-black font-bold uppercase tracking-wider mb-1">Status</p>
                        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-black tracking-widest uppercase ${ order.payment_method === 'COD' && order.status !== 'Delivered' ? 'bg-white text-black border border-black' : 'bg-white text-black border border-black' } print:border-none print:px-0 print:bg-transparent print:text-black`}>
                          <div className={`w-2 h-2 rounded-full ${ order.payment_method === 'COD' && order.status !== 'Delivered' ? 'bg-[#eab308]' : 'bg-[#22c55e]' } print:bg-white`} />
                          {order.payment_method === 'COD' && order.status !== 'Delivered' ? 'PENDING' : 'PAID'}
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] text-black font-bold uppercase tracking-wider mb-1">Method</p>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-black text-black text-sm font-bold">
                          <Wallet size={14} className="text-black print:hidden" />
                          {order.payment_method}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="order-1 md:order-2 text-right">
                    <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4 border-b border-black print:border-black pb-2">Summary</h3>
                    <div className="space-y-2 mb-4 text-sm">
                      <div className="flex justify-between items-center text-black font-medium"><span>Subtotal</span><span>₹{order.total_amount - (order.delivery_fee || 0)}</span></div>
                      <div className="flex justify-between items-center text-black font-medium"><span>Delivery</span><span>₹{order.delivery_fee || 0}</span></div>
                    </div>
                    <div className="flex justify-between items-center border-t-2 border-black print:border-black pt-4">
                      <span className="font-black text-black uppercase tracking-widest">Grand Total</span>
                      <span className="font-black text-3xl text-black">₹{order.total_amount}</span>
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                {events.length > 0 && (
                  <div className="mb-10">
                    <h3 className="text-xs font-bold text-black uppercase tracking-widest mb-4 border-b border-black print:border-black pb-2">Order Timeline</h3>
                    <div className="space-y-4">
                      {events.map((evt, i) => (
                        <div key={i} className="flex gap-4">
                          <div className="w-6 flex flex-col items-center">
                            <div className="w-5 h-5 rounded-full bg-[#22c55e] flex items-center justify-center shrink-0 border-2 border-white print:border-black">
                              <CheckCircle2 size={12} className="text-white" />
                            </div>
                            {i !== events.length - 1 && <div className="w-0.5 flex-1 bg-[#bbf7d0] mt-1 rounded-full print:bg-white" />}
                          </div>
                          <div className="pb-4">
                            <p className="font-bold text-black leading-none">{evt.event_type}</p>
                            <p className="text-xs text-black font-medium mt-1">{new Date(evt.created_at).toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true, month: 'short', day: 'numeric' })}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="border-t-2 border-black print:border-black pt-8 mt-8 text-center">
                  <h4 className="font-black text-black text-lg mb-1">Thank you for your order!</h4>
                  <p className="text-sm font-medium text-black mb-4">We appreciate your support.</p>
                  <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-xs font-bold text-black print:text-black uppercase tracking-widest">
                    {tenantProfile?.support_email && <span>✉ {tenantProfile.support_email}</span>}
                    {tenantProfile?.support_phone && <span>📞 {tenantProfile.support_phone}</span>}
                    {tenantProfile?.address && <span>📍 {tenantProfile.address.split(',')[0]}</span>}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
