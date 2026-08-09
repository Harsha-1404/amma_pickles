"use client";
import { useState } from "react";
import { Search, Plus, Bike, Edit2, CheckCircle, XCircle, MoreHorizontal } from "lucide-react";
import { useLiveDrivers, useLiveOrders } from "@/hooks/useRealtime";
import { toggleDriverStatus as dbToggleStatus, createDriver } from "@/lib/db";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";

export default function AdminDelivery() {
  const { drivers } = useLiveDrivers();
  const { orders } = useLiveOrders();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDriverData, setNewDriverData] = useState({ name: "", phone: "", isActive: true });

  const filteredDrivers = drivers.filter((driver: any) => 
    (driver.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
    (driver.phone || "").includes(searchQuery)
  );

  const handleToggleStatus = async (id: string, currentStatus: boolean, name: string) => {
    try {
      await dbToggleStatus(id, !currentStatus);
      toast.success(`${name} marked as ${!currentStatus ? 'Active' : 'Inactive'}`);
    } catch (error) {
      toast.error("Failed to update driver status");
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Delivery Partners</h1>
          <p className="text-zinc-500 font-medium mt-1">Manage your fleet and assign orders.</p>
        </div>
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="bg-zinc-900 text-white font-bold px-5 py-3 rounded-xl flex items-center gap-2 hover:bg-zinc-800 active:scale-95 transition-all shadow-md"
        >
          <Plus size={20} /> Add New Driver
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200 mb-6">
        <div className="relative w-full md:w-96">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search drivers by name or phone..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-11 pr-4 text-sm outline-none focus:border-zinc-400 transition-colors"
          />
        </div>
      </div>

      {/* Drivers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredDrivers.map((driver: any) => {
            const driverOrders = orders.filter((o: any) => o.driver_id === driver.id);
            const assignedCount = driverOrders.filter((o: any) => o.status === "Assigned" || o.status === "Picked Up").length;
            const completedCount = driverOrders.filter((o: any) => o.status === "Delivered").length;
            return (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              key={driver.id}
              className={`bg-white rounded-[2rem] p-6 shadow-sm border ${driver.is_active ? 'border-zinc-200' : 'border-red-200 bg-red-50/30'} relative overflow-hidden flex flex-col`}
            >
              
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${driver.is_active ? 'bg-brand text-black' : 'bg-red-100 text-red-500'}`}>
                    <Bike size={24} />
                  </div>
                  <div>
                    <h3 className="font-black text-xl text-zinc-900 leading-tight">{driver.name}</h3>
                    <p className="text-zinc-500 font-medium text-sm">{driver.phone}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${driver.is_active ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  {driver.is_active ? "Active" : "Inactive"}
                </span>
              </div>

              {/* Metrics */}
              <div className="flex gap-3 mb-8">
                <div className="flex-1 bg-zinc-50 rounded-xl p-3 border border-zinc-100">
                  <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Assigned Now</p>
                  <p className="font-black text-xl text-zinc-900">{assignedCount}</p>
                </div>
                <div className="flex-1 bg-zinc-50 rounded-xl p-3 border border-zinc-100">
                  <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Completed</p>
                  <p className="font-black text-xl text-zinc-900">{completedCount}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-zinc-100 pt-5">
                
                {/* Assign Orders Button */}
                <Link href="/admin/orders" className="flex-1">
                  <button 
                    disabled={!driver.is_active}
                    className="w-full bg-blue-50 text-blue-600 font-bold px-4 py-2.5 rounded-xl text-sm hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors transition-all active:scale-95"
                  >
                    Assign Orders
                  </button>
                </Link>

                <div className="flex gap-2 shrink-0">
                  <button title="Edit Driver" className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-600 flex items-center justify-center hover:bg-zinc-200 transition-colors transition-all active:scale-95">
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => handleToggleStatus(driver.id, driver.is_active, driver.name)}
                    title={driver.is_active ? "Deactivate Driver" : "Activate Driver"}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${driver.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                  >
                    {driver.is_active ? <XCircle size={18} /> : <CheckCircle size={18} />}
                  </button>
                </div>
              </div>

            </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Add Driver Modal Placeholder */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[2rem] p-6 md:p-8 w-full max-w-md shadow-2xl relative"
          >
            <h2 className="text-2xl font-black text-zinc-900 mb-6">Register Driver</h2>
            
             <div className="space-y-4">
               <div>
                 <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Driver Name</label>
                 <input 
                   type="text" 
                   value={newDriverData.name}
                   onChange={e => setNewDriverData({...newDriverData, name: e.target.value})}
                   className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400" 
                   placeholder="e.g. Ramesh Kumar" 
                 />
               </div>
               <div>
                 <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Phone Number</label>
                 <input 
                   type="tel" 
                   value={newDriverData.phone}
                   onChange={e => setNewDriverData({...newDriverData, phone: e.target.value})}
                   className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400" 
                   placeholder="e.g. 9876543210" 
                 />
               </div>
               <div className="pt-2">
                 <label className="flex items-center gap-3 cursor-pointer">
                   <input 
                     type="checkbox" 
                     checked={newDriverData.isActive}
                     onChange={e => setNewDriverData({...newDriverData, isActive: e.target.checked})}
                     className="w-5 h-5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900" 
                   />
                   <span className="font-bold text-zinc-700">Driver is currently active</span>
                 </label>
               </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button onClick={() => setIsAddModalOpen(false)} className="px-5 py-2.5 rounded-xl font-bold text-zinc-500 hover:bg-zinc-100 transition-colors">
                Cancel
              </button>
              <button 
                onClick={async () => { 
                  if(!newDriverData.name || !newDriverData.phone) return toast.error("Fill all fields");
                  const newId = "DRV-" + Math.floor(1000 + Math.random() * 9000);
                  try {
                    await createDriver({
                      driver_code: newId,
                      name: newDriverData.name,
                      phone: newDriverData.phone,
                      is_active: newDriverData.isActive,
                      total_earnings: 0,
                      paid_earnings: 0,
                    });
                    setIsAddModalOpen(false); 
                    setNewDriverData({ name: "", phone: "", isActive: true });
                    toast.success("Driver registered successfully"); 
                  } catch (error) {
                    toast.error("Failed to register driver");
                  }
                }} 
                className="bg-zinc-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-zinc-800 transition-colors"
              >
                Register
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
