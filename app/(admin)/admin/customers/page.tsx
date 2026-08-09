"use client";
import { useState } from "react";
import { Search, Eye, MapPin, Mail, Phone, Calendar } from "lucide-react";
import { useLiveCustomers, useLiveOrders } from "@/hooks/useRealtime";
import { motion } from "framer-motion";
import { formatAddress } from "@/lib/geocoding";

export default function AdminCustomers() {
  const { customers } = useLiveCustomers();
  const { orders } = useLiveOrders();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCustomers = customers.filter((customer: any) => 
    (customer.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
    (customer.phone || "").includes(searchQuery) ||
    (customer.email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Customers</h1>
          <p className="text-zinc-500 font-medium mt-1">View and manage your registered customers.</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200 mb-6 flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search by Name, Email, or Phone..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-11 pr-4 text-sm outline-none focus:border-zinc-400 transition-colors"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white border border-zinc-200 rounded-[2rem] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 text-xs font-bold uppercase tracking-wider">
                <th className="p-4 pl-6 whitespace-nowrap">Customer</th>
                <th className="p-4 whitespace-nowrap">Contact Info</th>
                <th className="p-4 whitespace-nowrap">Address</th>
                <th className="p-4 whitespace-nowrap text-center">Total Orders</th>
                <th className="p-4 whitespace-nowrap text-right">Total Spend</th>
                <th className="p-4 pr-6 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-zinc-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer: any) => {
                  // Calculate orders and spend for this customer based on user ID
                  const customerOrders = orders.filter((o: any) => o.customer_id === customer.id);
                  const totalSpend = customerOrders.reduce((sum: number, order: any) => sum + order.total_amount, 0);

                  return (
                    <tr key={customer.id} className="hover:bg-zinc-50 transition-colors group">
                      
                      {/* Name & Joined */}
                      <td className="p-4 pl-6 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-brand text-black font-black flex items-center justify-center shrink-0">
                            {customer.name?.charAt(0)?.toUpperCase() || "C"}
                          </div>
                          <div>
                            <p className="font-bold text-zinc-900">{customer.name || "Customer"}</p>
                            <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">
                              <Calendar size={10} /> Joined {new Date(customer.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="p-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-zinc-600 mb-1">
                          <Mail size={14} className="text-zinc-400" /> {customer.email}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-zinc-600 font-medium">
                          <Phone size={14} className="text-zinc-400" /> {customer.phone}
                        </div>
                      </td>

                      {/* Address */}
                      <td className="p-4 min-w-[200px] max-w-[300px]">
                        <div className="flex items-start gap-2 text-sm text-zinc-600">
                          <MapPin size={14} className="text-zinc-400 mt-1 shrink-0" />
                          <span className="truncate" title={formatAddress(customer.address)}>{formatAddress(customer.address)}</span>
                        </div>
                      </td>

                      {/* Orders Count */}
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center justify-center bg-zinc-100 text-zinc-800 font-bold px-3 py-1 rounded-lg">
                          {customerOrders.length}
                        </span>
                      </td>

                      {/* Spend */}
                      <td className="p-4 text-right whitespace-nowrap">
                        <p className="font-black text-green-600 text-lg">₹{totalSpend}</p>
                      </td>

                      {/* Actions */}
                      <td className="p-4 pr-6 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <button title="View Profile" className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-100 transition-colors transition-all active:scale-95">
                            <Eye size={16} />
                          </button>
                          <button title="View Orders" className="px-3 py-1 rounded-lg bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 transition-colors transition-all active:scale-95">
                            Orders
                          </button>
                        </div>
                      </td>

                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
