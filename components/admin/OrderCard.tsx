"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, Bike, XCircle, Eye, Phone, MapPin, Clock,
  Package, ChevronRight, CreditCard, Ticket, User,
  Printer, RotateCcw, Hash, Layers, ArrowLeft
} from "lucide-react";
import { formatAddress } from "@/lib/geocoding";

type OrderCardProps = {
  order: any;
  customer: any;
  driver: any;
  drivers: any[];
  onStatusChange: (id: string, status: string, driverId?: string) => void;
  onCancel: (id: string) => void;
  onExpand: (id: string) => void;
};

const statusConfig: Record<string, { color: string; bg: string; border: string; glow: string; icon: string }> = {
  Pending:    { color: "text-amber-600",  bg: "bg-amber-50",   border: "border-amber-200",  glow: "shadow-amber-100", icon: "⏳" },
  Confirmed:  { color: "text-blue-600",   bg: "bg-blue-50",    border: "border-blue-200",   glow: "shadow-blue-100",  icon: "✓" },
  Assigned:   { color: "text-purple-600",  bg: "bg-purple-50",  border: "border-purple-200", glow: "shadow-purple-100", icon: "🚴" },
  "Picked Up": { color: "text-indigo-600", bg: "bg-indigo-50",  border: "border-indigo-200", glow: "shadow-indigo-100", icon: "📦" },
  Delivered:  { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", glow: "shadow-emerald-100", icon: "✅" },
  Cancelled:  { color: "text-red-600",    bg: "bg-red-50",     border: "border-red-200",    glow: "shadow-red-100",   icon: "✕" },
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

export default function OrderCard({ order, customer, driver, drivers, onStatusChange, onCancel, onExpand }: OrderCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [showDriverSelect, setShowDriverSelect] = useState(false);
  const lastClickRef = useRef(0);

  const sc = statusConfig[order.status] || statusConfig.Pending;
  const items = order.order_items || [];
  const itemCount = items.reduce((sum: number, i: any) => sum + i.quantity, 0);

  const handleDoubleClick = () => {
    const now = Date.now();
    if (now - lastClickRef.current < 350) {
      setIsFlipped(!isFlipped);
      setShowDriverSelect(false);
    }
    lastClickRef.current = now;
  };

  const activeDrivers = drivers.filter((d: any) => d.approval_status === 'Approved' && d.online_status === 'Online');

  // Timeline steps
  const timelineSteps = [
    { label: "Placed", status: "Pending", time: order.created_at },
    { label: "Confirmed", status: "Confirmed", time: order.status !== "Pending" && order.status !== "Cancelled" ? order.updated_at : null },
    { label: "Assigned", status: "Assigned", time: ["Assigned", "Picked Up", "Delivered"].includes(order.status) ? order.updated_at : null },
    { label: "Picked Up", status: "Picked Up", time: ["Picked Up", "Delivered"].includes(order.status) ? order.updated_at : null },
    { label: "Delivered", status: "Delivered", time: order.status === "Delivered" ? order.updated_at : null },
  ];

  const statusOrder = ["Pending", "Confirmed", "Assigned", "Picked Up", "Delivered"];
  const currentStepIndex = statusOrder.indexOf(order.status);

  return (
    <div 
      className="group perspective-[1200px]" 
      style={{ perspective: "1200px" }}
      onClick={handleDoubleClick}
    >
      <motion.div
        className="relative w-full transition-transform duration-[600ms] ease-[cubic-bezier(0.4,0,0.2,1)]"
        style={{
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
        layout
      >
        {/* ═══════════════════ FRONT SIDE ═══════════════════ */}
        <div 
          className="w-full rounded-2xl border border-zinc-200/80 bg-white/80 backdrop-blur-xl shadow-sm hover:shadow-lg hover:border-zinc-300 transition-all duration-300 overflow-hidden"
          style={{ backfaceVisibility: "hidden" }}
        >
          {/* Status Strip */}
          <div className={`h-1 w-full ${sc.bg}`}>
            <motion.div 
              className={`h-full bg-gradient-to-r ${
                order.status === "Pending" ? "from-amber-400 to-amber-500" :
                order.status === "Confirmed" ? "from-blue-400 to-blue-500" :
                order.status === "Assigned" ? "from-purple-400 to-purple-500" :
                order.status === "Picked Up" ? "from-indigo-400 to-indigo-500" :
                order.status === "Delivered" ? "from-emerald-400 to-emerald-500" :
                "from-red-400 to-red-500"
              }`}
              initial={{ width: "0%" }}
              animate={{ width: `${Math.max(20, (currentStepIndex + 1) * 20)}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>

          <div className="p-4 space-y-3">
            {/* Header Row: Status + Time */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider ${sc.bg} ${sc.color} ${sc.border} border`}>
                  {sc.icon} {order.status}
                </span>
                {order.payment_status === "Paid" && (
                  <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                    PAID
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium">
                <Clock size={12} />
                {timeAgo(order.created_at)}
              </div>
            </div>

            {/* Customer Info */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center text-white font-black text-sm shrink-0">
                {(customer?.name || "?")[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-zinc-900 text-sm truncate">{customer?.name || "Unknown"}</p>
                <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                  <Phone size={10} />
                  <span>{customer?.phone || "N/A"}</span>
                </div>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-start gap-2 text-[11px] text-zinc-500 bg-zinc-50 rounded-lg px-2.5 py-2">
              <MapPin size={12} className="shrink-0 mt-0.5 text-zinc-400" />
              <span className="truncate">{formatAddress(order.delivery_address)}</span>
            </div>

            {/* Metrics Row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-zinc-50 rounded-xl px-3 py-2 text-center">
                <p className="text-[10px] text-zinc-400 font-medium uppercase">Items</p>
                <p className="text-sm font-black text-zinc-900">{itemCount}</p>
              </div>
              <div className="bg-zinc-50 rounded-xl px-3 py-2 text-center">
                <p className="text-[10px] text-zinc-400 font-medium uppercase">Amount</p>
                <p className="text-sm font-black text-zinc-900">₹{order.total_amount}</p>
              </div>
              <div className="bg-zinc-50 rounded-xl px-3 py-2 text-center">
                <p className="text-[10px] text-zinc-400 font-medium uppercase">Payment</p>
                <p className="text-[10px] font-bold text-zinc-700 truncate">{order.payment_method?.replace("Razorpay (Cards/UPI)", "Razorpay")}</p>
              </div>
            </div>

            {/* Order ID */}
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <div className="flex items-center gap-1 font-mono">
                <Hash size={10} />
                {order.id?.slice(0, 8)}...
              </div>
              <span className="text-[10px] text-zinc-300 italic">double-click to flip</span>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pt-1 border-t border-zinc-100" onClick={e => e.stopPropagation()}>
              {order.status === "Pending" && (
                <button 
                  onClick={() => onStatusChange(order.id, "Confirmed")}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Check size={14} /> Confirm
                </button>
              )}
              {order.status === "Confirmed" && (
                <div className="flex-1 relative">
                  <button 
                    onClick={() => setShowDriverSelect(!showDriverSelect)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-purple-50 text-purple-600 hover:bg-purple-100 border border-purple-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Bike size={14} /> Assign Driver
                  </button>
                  <AnimatePresence>
                    {showDriverSelect && (
                      <motion.div
                        initial={{ opacity: 0, y: -5, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -5, scale: 0.95 }}
                        className="absolute left-0 right-0 bottom-full mb-2 bg-white border border-zinc-200 rounded-xl shadow-2xl p-2 z-50 max-h-48 overflow-y-auto"
                      >
                        <p className="text-[10px] font-bold text-zinc-400 uppercase px-2 py-1">Select Driver</p>
                        {activeDrivers.length === 0 ? (
                          <p className="text-xs text-zinc-400 px-2 py-2">No active drivers</p>
                        ) : (
                          activeDrivers.map((d: any) => (
                            <button
                              key={d.id}
                              onClick={() => { onStatusChange(order.id, "Assigned", d.id); setShowDriverSelect(false); }}
                              className="w-full text-left px-3 py-2 hover:bg-zinc-50 rounded-lg flex items-center justify-between text-sm"
                            >
                              <span className="font-bold text-zinc-900">{d.name}</span>
                              <span className="text-[10px] text-zinc-400 font-mono">{d.driver_code}</span>
                            </button>
                          ))
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
              
              <button
                onClick={() => onExpand(order.id)}
                className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold bg-zinc-50 text-zinc-600 hover:bg-zinc-100 border border-zinc-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Eye size={14} />
              </button>

              {order.status !== "Delivered" && order.status !== "Cancelled" && (
                <button
                  onClick={() => onCancel(order.id)}
                  className="flex items-center justify-center py-2 px-3 rounded-xl text-xs font-bold bg-red-50 text-red-500 hover:bg-red-100 border border-red-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <XCircle size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════════ BACK SIDE ═══════════════════ */}
        <div 
          className="w-full absolute top-0 left-0 rounded-2xl border border-zinc-200/80 bg-white/90 backdrop-blur-xl shadow-lg overflow-hidden"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-zinc-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-[#CCFF00]" />
              <span className="font-bold text-sm">Order Details</span>
            </div>
            <span className="text-[10px] text-zinc-400 font-mono">#{order.id?.slice(0, 8)}</span>
          </div>

          <div className="p-4 space-y-4 max-h-[420px] overflow-y-auto" style={{ scrollbarWidth: "thin" }} onClick={e => e.stopPropagation()}>
            
            {/* Order Items */}
            <div>
              <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Package size={11} /> Order Items
              </h4>
              <div className="space-y-2">
                {items.length === 0 ? (
                  <p className="text-xs text-zinc-400 italic">No items data</p>
                ) : (
                  items.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-3 bg-zinc-50 rounded-xl p-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-200 flex items-center justify-center text-lg shrink-0">🫙</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-zinc-900 truncate">{item.product_name}</p>
                        <p className="text-[10px] text-zinc-400">{item.weight} × {item.quantity}</p>
                      </div>
                      <p className="text-xs font-black text-zinc-900">₹{item.price * item.quantity}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Coupon Info */}
            {order.coupon_code && (
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-3 border border-purple-100">
                <h4 className="text-[10px] font-black text-purple-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Ticket size={11} /> Coupon Applied
                </h4>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-700 bg-white px-2 py-1 rounded-lg border border-purple-200">{order.coupon_code}</span>
                  <span className="text-xs font-black text-emerald-600">-₹{order.discount_amount || 0}</span>
                </div>
              </div>
            )}

            {/* Driver Info */}
            {driver && (
              <div>
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Bike size={11} /> Assigned Driver
                </h4>
                <div className="flex items-center gap-3 bg-zinc-50 rounded-xl p-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm">
                    {driver.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-900">{driver.name}</p>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                      <span className="bg-zinc-200 px-1.5 py-0.5 rounded font-mono font-bold">{driver.driver_code}</span>
                      <span>{driver.phone}</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${driver.online_status === 'Online' ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-400'}`}>
                    {driver.online_status}
                  </span>
                </div>
              </div>
            )}

            {/* Timeline */}
            <div>
              <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock size={11} /> Timeline
              </h4>
              <div className="relative pl-4">
                {timelineSteps.map((step, idx) => {
                  const isCompleted = idx <= currentStepIndex && order.status !== "Cancelled";
                  const isCurrent = idx === currentStepIndex && order.status !== "Cancelled";
                  return (
                    <div key={idx} className="flex items-start gap-3 pb-3 last:pb-0 relative">
                      {/* Line */}
                      {idx < timelineSteps.length - 1 && (
                        <div className={`absolute left-[3px] top-4 w-0.5 h-full ${isCompleted ? 'bg-emerald-300' : 'bg-zinc-200'}`} />
                      )}
                      {/* Dot */}
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 relative z-10 ${
                        isCurrent ? 'bg-emerald-500 ring-4 ring-emerald-100' :
                        isCompleted ? 'bg-emerald-400' : 'bg-zinc-200'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-[11px] font-bold ${isCompleted ? 'text-zinc-900' : 'text-zinc-300'}`}>{step.label}</p>
                        {step.time && isCompleted && (
                          <p className="text-[10px] text-zinc-400">{new Date(step.time).toLocaleString()}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {order.status === "Cancelled" && (
                  <div className="flex items-start gap-3 relative">
                    <div className="w-2 h-2 rounded-full mt-1.5 bg-red-500 ring-4 ring-red-100 relative z-10" />
                    <p className="text-[11px] font-bold text-red-600">Cancelled</p>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Breakdown */}
            <div className="bg-zinc-50 rounded-xl p-3 space-y-1.5">
              <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CreditCard size={11} /> Payment
              </h4>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Subtotal</span>
                <span className="font-bold">₹{order.total_amount + (order.discount_amount || 0) - (order.delivery_fee || 0)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Delivery</span>
                <span className="font-bold">₹{order.delivery_fee || 0}</span>
              </div>
              {(order.discount_amount || 0) > 0 && (
                <div className="flex justify-between text-xs text-emerald-600">
                  <span>Discount</span>
                  <span className="font-bold">-₹{order.discount_amount}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black border-t border-zinc-200 pt-1.5 mt-1">
                <span>Total</span>
                <span>₹{order.total_amount}</span>
              </div>
            </div>

            {/* Quick Actions (Back) */}
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => window.open(`tel:${customer?.phone}`, '_self')}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 transition-all"
              >
                <Phone size={12} /> Call Customer
              </button>
              <button
                onClick={() => onExpand(order.id)}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold bg-zinc-900 text-[#CCFF00] hover:bg-zinc-800 transition-all"
              >
                <Eye size={12} /> Full View
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
