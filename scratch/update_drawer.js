const fs = require('fs');

const content = `import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MapPin, User, Phone, Mail, Package, Bike, CreditCard, Clock, Calendar, CheckCircle2, AlertCircle, ReceiptText, Truck, ChevronDown } from "lucide-react";

type OrderDrawerProps = {
  order: any;
  customer: any;
  driver: any;
  drivers?: any[];
  allOrders: any[];
  customers: any[];
  onClose: () => void;
  onStatusChange?: (id: string, newStatus: string, driverId?: string) => void;
  onCancel?: (id: string) => void;
};

const statusColors: Record<string, string> = {
  "Pending": "bg-amber-100 text-amber-800 border-amber-200",
  "Confirmed": "bg-blue-100 text-blue-800 border-blue-200",
  "Assigned": "bg-indigo-100 text-indigo-800 border-indigo-200",
  "Picked Up": "bg-purple-100 text-purple-800 border-purple-200",
  "Delivered": "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Cancelled": "bg-red-100 text-red-800 border-red-200",
};

const ALL_STATUSES = ["Pending", "Confirmed", "Assigned", "Picked Up", "Delivered"];

export default function OrderDrawer({ order, customer, driver, drivers = [], onClose, onStatusChange, onCancel }: OrderDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  // Modal States
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("customer_request");

  // Focus trap & Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showStatusDropdown) setShowStatusDropdown(false);
        else if (showDriverModal) setShowDriverModal(false);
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
  }, [onClose, showStatusDropdown, showDriverModal, showCancelDialog]);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const timelineEvents = [
    { label: "Order Placed", time: new Date(order.created_at).toLocaleString(), completed: true },
    { label: "Confirmed", time: order.status !== "Pending" ? "Completed" : "Pending", completed: order.status !== "Pending" && order.status !== "Cancelled" },
    { label: "Driver Assigned", time: order.driver_id ? "Completed" : "Pending", completed: !!order.driver_id },
    { label: "Picked Up", time: ["Picked Up", "Delivered"].includes(order.status) ? "Completed" : "Pending", completed: ["Picked Up", "Delivered"].includes(order.status) },
    { label: "Delivered", time: order.status === "Delivered" ? "Completed" : "Pending", completed: order.status === "Delivered" },
  ];
  if (order.status === "Cancelled") {
    timelineEvents.push({ label: "Cancelled", time: "Order Cancelled", completed: true });
  }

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
            <header className="sticky top-0 z-20 bg-white border-b border-zinc-200/60 px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Order #{order.id.slice(0, 8).toUpperCase()}</h2>
                  <span className={\`px-2.5 py-0.5 rounded-full text-xs font-bold border \${statusColors[order.status] || "bg-zinc-100 text-zinc-800"}\`}>
                    {order.status}
                  </span>
                </div>
                <p className="text-sm text-zinc-500 font-medium flex items-center gap-2">
                  <Calendar size={14} /> {new Date(order.created_at).toLocaleString()}
                </p>
              </div>
              <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-full transition-colors active:scale-95">
                <X size={24} />
              </button>
            </header>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <section className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <User size={16} className="text-zinc-400" /> Customer
                  </h3>
                  {customer ? (
                    <div className="space-y-2">
                      <p className="font-bold text-zinc-900">{customer.name}</p>
                      <p className="text-sm text-zinc-600 flex items-center gap-2"><Phone size={14} className="text-zinc-400"/> {customer.phone}</p>
                    </div>
                  ) : <p className="text-sm text-zinc-500">Customer details unavailable</p>}
                </div>
                <div className="w-px bg-zinc-100 hidden md:block"></div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <MapPin size={16} className="text-zinc-400" /> Delivery
                  </h3>
                  <p className="text-sm text-zinc-700 leading-relaxed font-medium">
                    {order.delivery_address?.street}, {order.delivery_address?.city} {order.delivery_address?.zip}
                  </p>
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm">
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Package size={16} className="text-zinc-400" /> Ordered Items
                </h3>
                <div className="space-y-4">
                  {(order.order_items || []).map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center py-2 border-b border-zinc-50 last:border-0 last:pb-0">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-zinc-100 rounded-lg flex items-center justify-center font-bold text-zinc-400">{item.quantity}x</div>
                        <div>
                          <p className="font-bold text-zinc-900">{item.product_name}</p>
                          <p className="text-xs text-zinc-500 font-medium">₹{item.price} each</p>
                        </div>
                      </div>
                      <p className="font-bold text-zinc-900">₹{item.price * item.quantity}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm">
                <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <CreditCard size={16} className="text-zinc-400" /> Payment
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm text-zinc-600 font-medium"><span>Subtotal</span><span>₹{order.total_amount - (order.delivery_fee || 0)}</span></div>
                  <div className="flex justify-between text-sm text-zinc-600 font-medium"><span>Delivery Fee</span><span>₹{order.delivery_fee || 0}</span></div>
                  <div className="pt-3 border-t border-zinc-100 flex justify-between font-black text-lg text-zinc-900"><span>Total</span><span>₹{order.total_amount}</span></div>
                  <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-zinc-500">Method</span>
                    <span className={\`px-3 py-1 rounded-lg text-xs font-bold \${order.payment_method === 'COD' ? 'bg-orange-100 text-orange-800' : 'bg-emerald-100 text-emerald-800'}\`}>{order.payment_method || 'Online'}</span>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
                <section className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm">
                  <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Clock size={16} className="text-zinc-400" /> Timeline
                  </h3>
                  <div className="space-y-4">
                    {timelineEvents.map((evt, idx) => (
                      <div key={idx} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={\`w-3 h-3 rounded-full \${evt.completed ? 'bg-brand' : 'bg-zinc-200'} mt-1\`}></div>
                          {idx !== timelineEvents.length - 1 && <div className={\`w-0.5 h-full \${evt.completed ? 'bg-brand/50' : 'bg-zinc-100'} my-1\`}></div>}
                        </div>
                        <div className="pb-4">
                          <p className={\`text-sm font-bold \${evt.completed ? 'text-zinc-900' : 'text-zinc-400'}\`}>{evt.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm h-fit">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                      <Bike size={16} className="text-zinc-400" /> Driver
                    </h3>
                    <button 
                      onClick={() => setShowDriverModal(true)}
                      disabled={order.status === "Cancelled" || order.status === "Delivered"}
                      className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md hover:bg-blue-100 disabled:opacity-50"
                    >
                      Assign
                    </button>
                  </div>
                  {driver ? (
                    <div className="space-y-3">
                      <p className="font-bold text-zinc-900">{driver.name}</p>
                      <p className="text-sm text-zinc-600 flex items-center gap-2"><Phone size={14} className="text-zinc-400"/> {driver.phone}</p>
                    </div>
                  ) : <div className="text-zinc-400 text-sm font-medium text-center py-4">No driver assigned</div>}
                </section>
              </div>
            </div>

            {/* Footer Actions */}
            <footer className="sticky bottom-0 bg-white border-t border-zinc-200/60 p-4 shrink-0 space-y-3">
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <button 
                    onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                    disabled={order.status === "Cancelled" || order.status === "Delivered"}
                    className="w-full bg-zinc-900 text-white font-bold py-3 rounded-xl hover:bg-zinc-800 active:scale-95 transition-all flex justify-center items-center gap-2 disabled:opacity-50"
                  >
                    <CheckCircle2 size={18} /> Update Status <ChevronDown size={16} />
                  </button>
                  
                  {/* Status Dropdown */}
                  <AnimatePresence>
                    {showStatusDropdown && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-xl shadow-xl border border-zinc-200 overflow-hidden z-30"
                      >
                        {ALL_STATUSES.map(st => (
                          <button 
                            key={st}
                            onClick={() => {
                              onStatusChange?.(order.id, st);
                              setShowStatusDropdown(false);
                            }}
                            className={\`w-full text-left px-4 py-3 text-sm font-bold hover:bg-zinc-50 transition-colors \${order.status === st ? 'bg-zinc-50 text-brand' : 'text-zinc-700'}\`}
                          >
                            {st}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button 
                  onClick={handlePrint}
                  className="flex-1 bg-white border-2 border-zinc-200 text-zinc-900 font-bold py-3 rounded-xl hover:bg-zinc-50 active:scale-95 transition-all flex justify-center items-center gap-2"
                >
                  <ReceiptText size={18} /> Print
                </button>
              </div>
              
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowCancelDialog(true)}
                  disabled={order.status === "Cancelled" || order.status === "Delivered"}
                  className="flex-1 text-red-500 font-bold py-2 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 text-sm"
                >
                  Cancel Order
                </button>
                <div className="flex-1 text-center" title="Coming Soon">
                  <span className="text-zinc-400 font-bold text-sm cursor-not-allowed">Refund (Soon)</span>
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
                <h3 className="text-xl font-bold text-zinc-900">Assign Driver</h3>
                <button onClick={() => setShowDriverModal(false)} className="p-2 bg-zinc-100 rounded-full hover:bg-zinc-200"><X size={18}/></button>
              </div>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                {availableDrivers.length === 0 ? (
                  <p className="text-zinc-500 text-center py-6 font-medium">No drivers are currently online.</p>
                ) : (
                  availableDrivers.map(d => (
                    <button 
                      key={d.id}
                      onClick={() => {
                        onStatusChange?.(order.id, "Assigned", d.id);
                        setShowDriverModal(false);
                      }}
                      className="w-full text-left p-4 rounded-xl border border-zinc-200 hover:border-brand hover:bg-brand/5 transition-all flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-zinc-900">{d.name}</p>
                        <p className="text-xs font-medium text-emerald-600 flex items-center gap-1 mt-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online</p>
                      </div>
                      <ChevronRight size={18} className="text-zinc-400" />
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
              <h3 className="text-xl font-bold text-zinc-900 mb-2">Cancel Order?</h3>
              <p className="text-zinc-500 text-sm mb-4">Are you sure you want to cancel this order? This action cannot be undone.</p>
              
              <div className="space-y-2 mb-6">
                <label className="text-xs font-bold text-zinc-700 uppercase">Reason</label>
                <select value={cancelReason} onChange={e => setCancelReason(e.target.value)} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-sm font-medium outline-none">
                  <option value="customer_request">Customer Requested</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="payment_failed">Payment Failed</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowCancelDialog(false)} className="flex-1 py-3 rounded-xl font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 transition-colors">Abort</button>
                <button 
                  onClick={() => {
                    onCancel?.(order.id);
                    setShowCancelDialog(false);
                  }} 
                  className="flex-1 py-3 rounded-xl font-bold text-white bg-red-500 hover:bg-red-600 transition-colors"
                >
                  Confirm Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invisible Invoice specifically formatted for Print Media */}
      <div className="hidden print:block w-full text-black bg-white p-8 absolute inset-0 z-[999]">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-black mb-1">INVOICE</h1>
            <p className="text-zinc-500 font-medium">Order #{order.id.toUpperCase()}</p>
          </div>
          <div className="text-right">
            <h2 className="font-bold text-xl">Amma Pickles</h2>
            <p className="text-zinc-500 text-sm">platform.com/ammapickles</p>
          </div>
        </div>
        
        <div className="flex justify-between mb-8 pb-8 border-b border-zinc-200">
          <div>
            <h3 className="text-sm font-bold text-zinc-400 uppercase mb-2">Bill To</h3>
            <p className="font-bold">{customer?.name}</p>
            <p className="text-sm">{customer?.phone}</p>
            <p className="text-sm mt-2 max-w-xs">{order.delivery_address?.street}, {order.delivery_address?.city} {order.delivery_address?.zip}</p>
          </div>
          <div className="text-right">
            <h3 className="text-sm font-bold text-zinc-400 uppercase mb-2">Date</h3>
            <p className="font-bold">{new Date(order.created_at).toLocaleDateString()}</p>
            <h3 className="text-sm font-bold text-zinc-400 uppercase mt-4 mb-2">Payment Status</h3>
            <p className="font-bold">{order.payment_method === 'COD' ? 'Cash on Delivery' : 'Paid Online'}</p>
          </div>
        </div>

        <table className="w-full mb-8">
          <thead>
            <tr className="border-b-2 border-black text-left">
              <th className="py-3 font-bold">Item</th>
              <th className="py-3 font-bold text-center">Qty</th>
              <th className="py-3 font-bold text-right">Price</th>
              <th className="py-3 font-bold text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {(order.order_items || []).map((item: any, i: number) => (
              <tr key={i} className="border-b border-zinc-200">
                <td className="py-4">{item.product_name}</td>
                <td className="py-4 text-center">{item.quantity}</td>
                <td className="py-4 text-right">₹{item.price}</td>
                <td className="py-4 text-right font-bold">₹{item.price * item.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="w-64 ml-auto space-y-3">
          <div className="flex justify-between text-zinc-600">
            <span>Subtotal</span>
            <span>₹{order.total_amount - (order.delivery_fee || 0)}</span>
          </div>
          <div className="flex justify-between text-zinc-600 pb-3 border-b border-black">
            <span>Delivery</span>
            <span>₹{order.delivery_fee || 0}</span>
          </div>
          <div className="flex justify-between font-black text-xl">
            <span>Total</span>
            <span>₹{order.total_amount}</span>
          </div>
        </div>
      </div>
    </>
  );
}
`;

fs.writeFileSync('components/admin/OrderDrawer.tsx', content, 'utf8');
console.log('OrderDrawer successfully replaced.');
