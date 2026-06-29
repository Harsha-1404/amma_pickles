"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter, LayoutGrid, List, Package } from "lucide-react";
export type OrderStatus = 'Pending' | 'Confirmed' | 'Assigned' | 'Picked Up' | 'Delivered' | 'Cancelled';
import { useLiveOrders, useLiveDrivers, useLiveCustomers } from "@/hooks/useRealtime";
import { updateOrderStatus as dbUpdateOrderStatus } from "@/lib/db";
import { toast } from "sonner";
import OrderCard from "@/components/admin/OrderCard";
import OrderExpandPanel from "@/components/admin/OrderExpandPanel";

export default function AdminOrders() {
  const { orders } = useLiveOrders();
  const { drivers } = useLiveDrivers();
  const { customers } = useLiveCustomers();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<OrderStatus | "All">("All");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const filteredOrders = orders.filter((order: any) => {
    const customer = customers.find((c: any) => c.id === order.customer_id);
    const customerName = customer?.name || "Unknown";
    const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          customerName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = activeFilter === "All" || order.status === activeFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (id: string, newStatus: string, driverId?: string) => {
    try {
      await dbUpdateOrderStatus(id, newStatus, driverId);
      toast.success(`Order updated to ${newStatus}`);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to update order status");
    }
  };

  const handleCancelOrder = async (id: string) => {
    if (confirm("Are you sure you want to cancel this order?")) {
      try {
        await dbUpdateOrderStatus(id, "Cancelled");
        toast.success("Order cancelled successfully.");
      } catch (error: any) {
        console.error(error);
        toast.error(error.message || "Failed to cancel order");
      }
    }
  };

  // Status counts for filter badges
  const statusCounts: Record<string, number> = {
    All: orders.length,
    Pending: orders.filter((o: any) => o.status === "Pending").length,
    Confirmed: orders.filter((o: any) => o.status === "Confirmed").length,
    Assigned: orders.filter((o: any) => o.status === "Assigned").length,
    "Picked Up": orders.filter((o: any) => o.status === "Picked Up").length,
    Delivered: orders.filter((o: any) => o.status === "Delivered").length,
    Cancelled: orders.filter((o: any) => o.status === "Cancelled").length,
  };

  const expandedOrder = expandedOrderId ? orders.find((o: any) => o.id === expandedOrderId) : null;
  const expandedCustomer = expandedOrder ? customers.find((c: any) => c.id === expandedOrder.customer_id) : null;
  const expandedDriver = expandedOrder?.driver_id ? drivers.find((d: any) => d.id === expandedOrder.driver_id) : null;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Orders</h1>
          <p className="text-zinc-400 font-medium mt-0.5 text-sm">{orders.length} total orders • {statusCounts.Pending} need attention</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white/80 backdrop-blur-xl p-3 rounded-2xl shadow-sm border border-zinc-200/80 mb-6 space-y-3">
        
        {/* Search */}
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search by Order ID, Customer Name..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-11 pr-4 text-sm outline-none focus:border-zinc-400 focus:bg-white transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {["All", "Pending", "Confirmed", "Assigned", "Picked Up", "Delivered", "Cancelled"].map((status) => (
            <button 
              key={status}
              onClick={() => setActiveFilter(status as any)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeFilter === status 
                  ? 'bg-zinc-900 text-white shadow-lg shadow-zinc-200' 
                  : 'bg-zinc-50 text-zinc-500 hover:bg-zinc-100 border border-zinc-200'
              }`}
            >
              {status}
              {statusCounts[status] > 0 && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-black ${
                  activeFilter === status ? 'bg-white/20 text-white' : 'bg-zinc-200 text-zinc-600'
                }`}>
                  {statusCounts[status]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20 text-zinc-400"
        >
          <Package size={48} className="mb-4 text-zinc-200" />
          <p className="font-bold text-lg text-zinc-500">No orders found</p>
          <p className="text-sm">Try changing your filters or search query.</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map((order: any, idx: number) => {
            const customer = customers.find((c: any) => c.id === order.customer_id);
            const driver = order.driver_id ? drivers.find((d: any) => d.id === order.driver_id) : null;
            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.3 }}
              >
                <OrderCard
                  order={order}
                  customer={customer}
                  driver={driver}
                  drivers={drivers}
                  onStatusChange={handleStatusChange}
                  onCancel={handleCancelOrder}
                  onExpand={setExpandedOrderId}
                />
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Expand Panel Overlay */}
      <AnimatePresence>
        {expandedOrder && (
          <OrderExpandPanel
            order={expandedOrder}
            customer={expandedCustomer}
            driver={expandedDriver}
            allOrders={orders}
            customers={customers}
            onClose={() => setExpandedOrderId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
