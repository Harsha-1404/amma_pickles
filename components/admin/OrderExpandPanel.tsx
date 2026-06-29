"use client";

import { motion } from "framer-motion";
import {
  X, Package, Bike, Clock, CreditCard, MapPin, Phone,
  Ticket, User, Printer, ChevronRight, Hash, ShoppingCart,
  ArrowLeft, Mail
} from "lucide-react";
import { formatAddress } from "@/lib/geocoding";

type OrderExpandPanelProps = {
  order: any;
  customer: any;
  driver: any;
  allOrders: any[];
  customers: any[];
  onClose: () => void;
};

function timeAgo(dateStr: string) {
  const now = new Date();
  const d = new Date(dateStr);
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function OrderExpandPanel({ order, customer, driver, allOrders, customers, onClose }: OrderExpandPanelProps) {
  const items = order.order_items || [];
  const itemCount = items.reduce((sum: number, i: any) => sum + i.quantity, 0);
  
  // Customer's previous orders
  const customerOrders = allOrders
    .filter((o: any) => o.customer_id === order.customer_id && o.id !== order.id)
    .slice(0, 5);

  const customerTotalSpent = allOrders
    .filter((o: any) => o.customer_id === order.customer_id && o.status !== "Cancelled")
    .reduce((sum: number, o: any) => sum + (o.total_amount || 0), 0);

  // Timeline
  const statusOrder = ["Pending", "Confirmed", "Assigned", "Picked Up", "Delivered"];
  const currentStepIndex = statusOrder.indexOf(order.status);
  const timelineSteps = [
    { label: "Order Placed", status: "Pending", time: order.created_at, icon: <ShoppingCart size={14} /> },
    { label: "Confirmed", status: "Confirmed", time: order.status !== "Pending" && order.status !== "Cancelled" ? order.updated_at : null, icon: <Package size={14} /> },
    { label: "Driver Assigned", status: "Assigned", time: ["Assigned", "Picked Up", "Delivered"].includes(order.status) ? order.updated_at : null, icon: <Bike size={14} /> },
    { label: "Picked Up", status: "Picked Up", time: ["Picked Up", "Delivered"].includes(order.status) ? order.updated_at : null, icon: <Package size={14} /> },
    { label: "Delivered", status: "Delivered", time: order.status === "Delivered" ? order.updated_at : null, icon: <MapPin size={14} /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center overflow-y-auto p-4 pt-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.95 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl w-full max-w-4xl border border-zinc-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-zinc-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
              <ArrowLeft size={16} />
            </button>
            <div>
              <h2 className="font-black text-lg">Order Details</h2>
              <p className="text-zinc-400 text-xs font-mono">#{order.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase ${
              order.status === "Pending" ? "bg-amber-500/20 text-amber-300" :
              order.status === "Confirmed" ? "bg-blue-500/20 text-blue-300" :
              order.status === "Assigned" ? "bg-purple-500/20 text-purple-300" :
              order.status === "Picked Up" ? "bg-indigo-500/20 text-indigo-300" :
              order.status === "Delivered" ? "bg-emerald-500/20 text-emerald-300" :
              "bg-red-500/20 text-red-300"
            }`}>
              {order.status}
            </span>
            <button onClick={onClose} className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          
          {/* Top Summary Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100">
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Total Amount</p>
              <p className="text-2xl font-black text-zinc-900 mt-1">₹{order.total_amount}</p>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100">
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Items</p>
              <p className="text-2xl font-black text-zinc-900 mt-1">{itemCount}</p>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100">
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Payment</p>
              <p className="text-sm font-bold text-zinc-900 mt-1">{order.payment_method}</p>
              <p className="text-[10px] text-zinc-400">{order.payment_status}</p>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100">
              <p className="text-[10px] text-zinc-400 font-bold uppercase">Placed</p>
              <p className="text-sm font-bold text-zinc-900 mt-1">{timeAgo(order.created_at)}</p>
              <p className="text-[10px] text-zinc-400">{new Date(order.created_at).toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column */}
            <div className="space-y-6">
              
              {/* Customer Info */}
              <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
                <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <User size={13} /> Customer
                </h3>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center text-white font-black text-lg">
                    {(customer?.name || "?")[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-zinc-900">{customer?.name || "Unknown"}</p>
                    <p className="text-xs text-zinc-400">{customer?.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 bg-zinc-50 rounded-xl px-3 py-2">
                    <Phone size={12} className="text-zinc-400" />
                    <span className="font-medium">{customer?.phone || "N/A"}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-zinc-50 rounded-xl px-3 py-2">
                    <ShoppingCart size={12} className="text-zinc-400" />
                    <span className="font-medium">{customerOrders.length + 1} orders</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 bg-zinc-50 rounded-xl px-3 py-2 text-xs">
                  <MapPin size={12} className="text-zinc-400 shrink-0 mt-0.5" />
                  <span className="text-zinc-600">{formatAddress(order.delivery_address)}</span>
                </div>
                <div className="bg-gradient-to-r from-zinc-900 to-zinc-800 rounded-xl px-3 py-2 text-xs text-white flex justify-between">
                  <span className="text-zinc-400">Lifetime Spend</span>
                  <span className="font-black text-[#CCFF00]">₹{customerTotalSpent.toLocaleString()}</span>
                </div>
              </div>

              {/* Order Items */}
              <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
                <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Package size={13} /> Order Items ({items.length})
                </h3>
                <div className="space-y-2">
                  {items.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-3 bg-zinc-50 rounded-xl p-3 hover:bg-zinc-100 transition-colors">
                      <div className="w-10 h-10 rounded-xl bg-zinc-200 flex items-center justify-center text-xl">🫙</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-zinc-900">{item.product_name}</p>
                        <p className="text-[11px] text-zinc-400">{item.weight} × {item.quantity}</p>
                      </div>
                      <p className="text-sm font-black text-zinc-900">₹{item.price * item.quantity}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Coupon */}
              {order.coupon_code && (
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl border border-purple-200 p-4 space-y-2">
                  <h3 className="text-xs font-black text-purple-500 uppercase tracking-wider flex items-center gap-2">
                    <Ticket size={13} /> Coupon Applied
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-purple-700 bg-white px-3 py-1.5 rounded-xl border border-purple-200">{order.coupon_code}</span>
                    <span className="text-lg font-black text-emerald-600">-₹{order.discount_amount || 0}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              
              {/* Timeline */}
              <div className="bg-white rounded-2xl border border-zinc-200 p-4">
                <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Clock size={13} /> Order Timeline
                </h3>
                <div className="space-y-0">
                  {timelineSteps.map((step, idx) => {
                    const isCompleted = idx <= currentStepIndex && order.status !== "Cancelled";
                    const isCurrent = idx === currentStepIndex && order.status !== "Cancelled";
                    return (
                      <div key={idx} className="flex items-start gap-4 relative pb-6 last:pb-0">
                        {idx < timelineSteps.length - 1 && (
                          <div className={`absolute left-[15px] top-8 w-0.5 h-[calc(100%-16px)] ${isCompleted ? 'bg-emerald-300' : 'bg-zinc-100'}`} />
                        )}
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 relative z-10 ${
                          isCurrent ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200' :
                          isCompleted ? 'bg-emerald-100 text-emerald-600' : 'bg-zinc-100 text-zinc-300'
                        }`}>
                          {step.icon}
                        </div>
                        <div>
                          <p className={`text-sm font-bold ${isCompleted ? 'text-zinc-900' : 'text-zinc-300'}`}>{step.label}</p>
                          {step.time && isCompleted && (
                            <p className="text-[11px] text-zinc-400 mt-0.5">{new Date(step.time).toLocaleString()}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {order.status === "Cancelled" && (
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                        <X size={14} />
                      </div>
                      <p className="text-sm font-bold text-red-600">Cancelled</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Driver Info */}
              {driver && (
                <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
                  <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <Bike size={13} /> Delivery Driver
                  </h3>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-black text-lg">
                      {driver.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-zinc-900">{driver.name}</p>
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="bg-zinc-100 px-2 py-0.5 rounded font-mono font-bold">{driver.driver_code}</span>
                        <span>{driver.vehicle_type} • {driver.vehicle_number}</span>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-xl text-xs font-bold ${driver.online_status === 'Online' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-zinc-100 text-zinc-400'}`}>
                      {driver.online_status}
                    </span>
                  </div>
                  <button 
                    onClick={() => window.open(`tel:${driver.phone}`, '_self')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-purple-50 text-purple-600 hover:bg-purple-100 border border-purple-200 transition-all"
                  >
                    <Phone size={14} /> Call Driver ({driver.phone})
                  </button>
                </div>
              )}

              {/* Payment Breakdown */}
              <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
                <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <CreditCard size={13} /> Payment Breakdown
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-500">Subtotal</span>
                    <span className="font-bold">₹{order.total_amount + (order.discount_amount || 0) - (order.delivery_fee || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-500">Delivery Fee</span>
                    <span className="font-bold">₹{order.delivery_fee || 0}</span>
                  </div>
                  {(order.discount_amount || 0) > 0 && (
                    <div className="flex justify-between text-sm text-emerald-600">
                      <span>Discount</span>
                      <span className="font-bold">-₹{order.discount_amount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-black border-t border-zinc-200 pt-3 mt-2">
                    <span>Total</span>
                    <span>₹{order.total_amount}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400 bg-zinc-50 rounded-xl px-3 py-2">
                  <CreditCard size={12} />
                  <span>{order.payment_method}</span>
                  <span>•</span>
                  <span className={`font-bold ${order.payment_status === 'Paid' ? 'text-emerald-600' : 'text-amber-600'}`}>{order.payment_status}</span>
                  {order.transaction_id && <span className="font-mono text-[10px]">TXN: {order.transaction_id}</span>}
                </div>
              </div>

              {/* Customer Previous Orders */}
              {customerOrders.length > 0 && (
                <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-3">
                  <h3 className="text-xs font-black text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <ShoppingCart size={13} /> Previous Orders ({customerOrders.length})
                  </h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
                    {customerOrders.map((o: any) => (
                      <div key={o.id} className="flex items-center justify-between bg-zinc-50 rounded-xl px-3 py-2">
                        <div>
                          <p className="text-xs font-bold text-zinc-900">₹{o.total_amount}</p>
                          <p className="text-[10px] text-zinc-400">{new Date(o.created_at).toLocaleDateString()}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                          o.status === "Delivered" ? 'bg-emerald-50 text-emerald-600' :
                          o.status === "Cancelled" ? 'bg-red-50 text-red-500' : 'bg-zinc-100 text-zinc-500'
                        }`}>{o.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
