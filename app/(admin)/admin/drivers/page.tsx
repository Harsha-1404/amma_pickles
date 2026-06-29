"use client";

import { useState } from "react";
import { Search, MapPin, Phone, Calendar, Bike, Banknote, Edit, CheckCircle2, XCircle, Power, ShieldCheck, Map, Clock } from "lucide-react";
import { useLiveDrivers, useLiveOrders } from "@/hooks/useRealtime";
import { updateDriver as dbUpdateDriver } from "@/lib/db";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { formatAddress } from "@/lib/geocoding";

export default function AdminDrivers() {
  const { drivers } = useLiveDrivers();
  const { orders } = useLiveOrders();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  const filteredDrivers = drivers.filter((driver: any) => {
    const matchesSearch = (driver.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (driver.phone || "").includes(searchQuery) ||
                          (driver.driver_code || "").toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStatus === "All") return matchesSearch;
    return matchesSearch && driver.approval_status === filterStatus;
  });

  const handlePay = async (driverId: string, currentPaid: number, pendingAmount: number) => {
    if (pendingAmount <= 0) {
      toast.error("No pending earnings for this driver.");
      return;
    }
    
    if (confirm(`Are you sure you want to mark ₹${pendingAmount} as paid?`)) {
      try {
        await dbUpdateDriver(driverId, { paid_earnings: currentPaid + pendingAmount });
        toast.success(`Successfully paid ₹${pendingAmount} to driver.`);
      } catch (error: any) {
        toast.error("Failed to pay driver.");
      }
    }
  };

  const handleUpdateApproval = async (driverId: string, status: string) => {
    try {
      await dbUpdateDriver(driverId, { approval_status: status });
      toast.success(`Driver status updated to ${status}`);
    } catch (e) {
      toast.error("Failed to update status");
    }
  };

  const handleCall = (phone: string) => {
    window.location.href = `tel:+91${phone}`;
  };

  const handleNavigate = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, "_blank");
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900 flex items-center gap-2">
            <Bike size={28} className="text-[#CCFF00]" />
            Driver Management
          </h1>
          <p className="text-zinc-500 font-medium mt-1">Approve and manage delivery partners across the platform.</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200 mb-6 flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search by Name, Code, or Phone..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-11 pr-4 text-sm font-medium outline-none focus:border-[#CCFF00] transition-colors"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {["All", "Pending Approval", "Approved", "Suspended"].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${filterStatus === status ? 'bg-zinc-900 text-[#CCFF00]' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Drivers Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {filteredDrivers.length === 0 ? (
          <div className="col-span-1 xl:col-span-2 p-16 text-center text-zinc-500 bg-white rounded-[2rem] border border-zinc-200 shadow-sm flex flex-col items-center justify-center">
            <Bike size={48} className="mb-4 opacity-30 text-zinc-400" />
            <p className="font-bold text-lg text-zinc-600">No drivers found.</p>
            <p className="text-sm">Try adjusting your search or filters.</p>
          </div>
        ) : (
          filteredDrivers.map((driver: any) => {
            const pendingEarnings = (driver.total_earnings || 0) - (driver.paid_earnings || 0);
            
            // Get today's deliveries
            const today = new Date().toISOString().split('T')[0];
            const driverOrders = orders.filter((o: any) => o.driver_id === driver.id);
            const todaysCompleted = driverOrders.filter((o: any) => o.status === "Delivered" && o.created_at.startsWith(today)).length;
            
            return (
              <motion.div 
                key={driver.id} 
                layout
                className="bg-white border border-zinc-200 rounded-[2rem] shadow-sm p-6 relative overflow-hidden"
              >
                {/* Status Indicator */}
                <div className="absolute top-0 right-0 px-4 py-3 flex gap-2">
                  <div className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border ${
                    driver.online_status === 'Online' ? 'bg-[#CCFF00]/10 text-green-700 border-[#CCFF00]' : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                  }`}>
                    <Power size={10} />
                    {driver.online_status}
                  </div>
                </div>

                {/* Profile Header */}
                <div className="flex items-start gap-4 mb-6 pt-2">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-400 shrink-0 border border-zinc-200 shadow-inner">
                    <Bike size={28} />
                  </div>
                  <div>
                    <h3 className="font-black text-xl text-zinc-900 leading-tight">{driver.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="bg-zinc-900 text-[#CCFF00] font-bold px-2 py-0.5 rounded text-xs">{driver.driver_code}</span>
                      <span className="text-zinc-500 text-sm font-medium">{driver.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Approval Controls */}
                <div className="bg-zinc-50 rounded-xl p-3 border border-zinc-200 mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {driver.approval_status === "Pending Approval" && <Clock size={16} className="text-orange-500" />}
                    {driver.approval_status === "Approved" && <ShieldCheck size={16} className="text-green-500" />}
                    {driver.approval_status === "Suspended" && <XCircle size={16} className="text-red-500" />}
                    <span className="text-sm font-bold text-zinc-700">{driver.approval_status}</span>
                  </div>
                  
                  <div className="flex gap-2">
                    {driver.approval_status !== "Approved" && (
                      <button onClick={() => handleUpdateApproval(driver.id, "Approved")} className="px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-xs font-bold transition-colors">Approve</button>
                    )}
                    {driver.approval_status !== "Suspended" && (
                      <button onClick={() => handleUpdateApproval(driver.id, "Suspended")} className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors">Suspend</button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                  {/* Vehicle Info */}
                  <div className="bg-white rounded-xl p-3 border border-zinc-100 shadow-sm col-span-2">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Vehicle</p>
                    <p className="font-bold text-sm text-zinc-900">{driver.vehicle_type || "N/A"}</p>
                    <p className="text-xs text-zinc-500 uppercase">{driver.vehicle_number || "N/A"}</p>
                  </div>
                  
                  {/* Performance */}
                  <div className="bg-white rounded-xl p-3 border border-zinc-100 shadow-sm">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Today</p>
                    <p className="font-bold text-lg text-zinc-900">{todaysCompleted}</p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-zinc-100 shadow-sm">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Total</p>
                    <p className="font-bold text-lg text-zinc-900">{driver.completed_orders || 0}</p>
                  </div>
                </div>

                {/* Financials Row */}
                <div className="flex gap-3 pt-5 border-t border-zinc-100 mb-5">
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Total Earned</p>
                    <p className="font-black text-lg text-zinc-900">₹{driver.total_earnings || 0}</p>
                  </div>
                  
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Pending Pay</p>
                    <p className={`font-black text-lg ${pendingEarnings > 0 ? 'text-orange-500' : 'text-green-500'}`}>
                      ₹{pendingEarnings}
                    </p>
                  </div>

                  <button 
                    onClick={() => handlePay(driver.id, driver.paid_earnings || 0, pendingEarnings)}
                    disabled={pendingEarnings <= 0}
                    className="flex-none bg-zinc-900 text-white font-bold px-4 rounded-xl flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Banknote size={16} /> Pay
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => handleCall(driver.phone)}
                    className="flex items-center justify-center gap-2 bg-zinc-100 text-zinc-700 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 transition-colors"
                  >
                    <Phone size={16} /> Call Driver
                  </button>
                  <button 
                    onClick={() => {
                      if (driver.latitude && driver.longitude) {
                        handleNavigate(driver.latitude, driver.longitude);
                      } else {
                        toast.error("Location not available for this driver");
                      }
                    }}
                    className="flex items-center justify-center gap-2 bg-zinc-100 text-zinc-700 py-3 rounded-xl font-bold text-sm hover:bg-zinc-200 transition-colors"
                  >
                    <Map size={16} /> Live Location
                  </button>
                </div>

              </motion.div>
            )
          })
        )}
      </div>

    </div>
  );
}
