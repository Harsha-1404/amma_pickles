import { motion } from "framer-motion";
import { Bike, Clock, Package, User, MapPin } from "lucide-react";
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

const statusConfig: Record<string, { color: string; bg: string; border: string }> = {
  Pending:    { color: "text-amber-600",  bg: "bg-amber-50",   border: "border-amber-200" },
  Confirmed:  { color: "text-blue-600",   bg: "bg-blue-50",    border: "border-blue-200" },
  Assigned:   { color: "text-purple-600",  bg: "bg-purple-50",  border: "border-purple-200" },
  "Picked Up": { color: "text-indigo-600", bg: "bg-indigo-50",  border: "border-indigo-200" },
  Delivered:  { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
  Cancelled:  { color: "text-red-600",    bg: "bg-red-50",     border: "border-red-200" },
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

export default function OrderCard({ order, customer, driver, onExpand }: OrderCardProps) {
  const sc = statusConfig[order.status] || statusConfig.Pending;
  const items = order.order_items || [];
  const itemCount = items.reduce((sum: number, i: any) => sum + i.quantity, 0);

  return (
    <div 
      onClick={() => onExpand(order.id)}
      className="group w-full rounded-2xl border border-zinc-200 bg-white shadow-sm hover:shadow-md hover:border-zinc-300 transition-all duration-300 overflow-hidden cursor-pointer active:scale-[0.98]"
    >
      {/* Header */}
      <div className="p-4 border-b border-zinc-100 flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-black text-lg text-zinc-900 tracking-tight">#{order.id.slice(0, 8).toUpperCase()}</span>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${sc.bg} ${sc.color} ${sc.border} uppercase tracking-wider`}>
              {order.status}
            </span>
          </div>
          <p className="text-xs font-bold text-zinc-400 flex items-center gap-1">
            <Clock size={12} /> {timeAgo(order.created_at)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-black text-zinc-900">₹{order.total_amount}</p>
          <p className={`text-[10px] font-bold ${order.payment_method === 'COD' ? 'text-orange-500' : 'text-emerald-500'}`}>
            {order.payment_method || 'Online'}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        {/* Customer */}
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center shrink-0">
            <User size={12} className="text-zinc-500" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-zinc-900 truncate">{customer?.name || "Unknown Customer"}</p>
            <p className="text-xs text-zinc-500 font-medium truncate flex items-center gap-1 mt-0.5">
              <MapPin size={10} /> {formatAddress(order.delivery_address)}
            </p>
          </div>
        </div>

        {/* Items Summary */}
        <div className="flex items-center gap-2.5 bg-zinc-50 rounded-xl p-2 border border-zinc-100">
          <div className="w-6 h-6 rounded-md bg-white border border-zinc-200 flex items-center justify-center shrink-0">
            <Package size={12} className="text-zinc-500" />
          </div>
          <p className="text-xs font-bold text-zinc-700 truncate">
            {itemCount} item{itemCount !== 1 ? 's' : ''}: {items.map((i:any) => i.product_name).join(', ')}
          </p>
        </div>

        {/* Driver */}
        {order.driver_id && (
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Bike size={12} />
            </div>
            <p className="text-xs font-bold text-zinc-700 truncate">{driver?.name || "Driver Assigned"}</p>
          </div>
        )}
      </div>
    </div>
  );
}
