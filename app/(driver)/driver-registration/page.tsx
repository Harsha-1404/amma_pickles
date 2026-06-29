"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bike, Loader2, Navigation, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { createDriverProfile } from "@/lib/db";
import { supabase } from "@/lib/supabase";
import { reverseGeocode, formatAddress } from "@/lib/geocoding";
import { toast } from "sonner";
import { Geolocation } from '@capacitor/geolocation';

export default function DriverRegistrationView() {


  const router = useRouter();
  const { login } = useAuthStore();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    vehicleType: "",
    vehicleNumber: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.vehicleType || !form.vehicleNumber) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setIsProcessing(true);

    try {
      // Generate permanent Driver Code
      const driverCode = "DRV-" + Math.floor(1000 + Math.random() * 9000);
      
      const newDriverPayload = {
        auth_user_id: null,
        driver_code: driverCode, 
        email: `${form.phone}@driver.ammapickles.com`,
        name: form.name,
        phone: form.phone,
        vehicle_type: form.vehicleType,
        vehicle_number: form.vehicleNumber,
        online_status: 'Offline',
        approval_status: 'Pending Approval'
      };

      const createdDriver = await createDriverProfile(newDriverPayload);

      toast.success("Registration complete! Waiting for admin approval.");
      setSuccessCode(driverCode);
      setIsProcessing(false);
    } catch (error: any) {
      console.error("Registration Error Details:", error);
      const errorMessage = error?.message || error?.details || JSON.stringify(error) || "Failed to register.";
      
      if (errorMessage.includes('unique constraint')) {
        toast.error("This phone number is already registered to a driver.");
      } else {
        toast.error(errorMessage);
      }
      setIsProcessing(false);
    }
  };

  if (successCode) {
    return (
      <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center font-sans p-6">
        <div className="bg-zinc-800/80 backdrop-blur-xl border border-zinc-700 p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl">
          <div className="w-16 h-16 bg-[#CCFF00] rounded-full mx-auto flex items-center justify-center mb-6">
            <Bike size={32} className="text-black" />
          </div>
          <h1 className="text-2xl font-black text-white mb-2">Application Submitted!</h1>
          <p className="text-zinc-400 text-sm mb-6">Your Driver Code is highly important. Please save it. You will use this code to log into the driver app once you are approved.</p>
          
          <div className="bg-black/50 border border-zinc-700 p-4 rounded-xl mb-8">
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider mb-1">Your Driver Code</p>
            <p className="text-3xl font-black text-[#CCFF00]">{successCode}</p>
          </div>

          <button 
            onClick={() => router.push("/driver-login")}
            className="w-full bg-[#CCFF00] text-black font-bold py-3.5 rounded-xl hover:bg-[#bbf000] transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col font-sans relative overflow-hidden">
      
      {/* Background Decor */}
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-[#CCFF00] rounded-full blur-[150px] opacity-20 pointer-events-none" />

      {/* Main Content */}
      <div className="flex-1 flex flex-col justify-center px-6 py-12 relative z-10 max-w-md mx-auto w-full">
        
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#CCFF00] rounded-3xl mx-auto flex items-center justify-center mb-4 shadow-lg">
            <Bike size={32} className="text-black" />
          </div>
          <h1 className="text-2xl font-black text-white leading-tight">
            Complete Registration
          </h1>
          <p className="text-zinc-400 text-sm mt-2 font-medium">
            We need a few details before you can start delivering.
          </p>
        </div>

        <div className="bg-zinc-800/50 backdrop-blur-xl border border-zinc-700/50 rounded-[2rem] p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 block">Full Name</label>
                <input 
                  type="text" 
                  value={form.name}
                  onChange={(e) => setForm({...form, name: e.target.value})}
                  placeholder="John Doe" 
                  className="w-full bg-zinc-900/80 border border-zinc-700 rounded-xl py-3 px-4 text-white text-sm font-medium outline-none focus:border-[#CCFF00] transition-colors"
                  required
                />
              </div>
              
              <div className="col-span-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 block">Phone Number</label>
                <input 
                  type="tel" 
                  value={form.phone}
                  onChange={(e) => setForm({...form, phone: e.target.value})}
                  placeholder="9876543210" 
                  className="w-full bg-zinc-900/80 border border-zinc-700 rounded-xl py-3 px-4 text-white text-sm font-medium outline-none focus:border-[#CCFF00] transition-colors"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 block">Vehicle Type</label>
                <select 
                  value={form.vehicleType}
                  onChange={(e) => setForm({...form, vehicleType: e.target.value})}
                  className="w-full bg-zinc-900/80 border border-zinc-700 rounded-xl py-3 px-4 text-white text-sm font-medium outline-none focus:border-[#CCFF00] transition-colors appearance-none"
                  required
                >
                  <option value="" disabled>Select</option>
                  <option value="Bike">Bike</option>
                  <option value="Scooter">Scooter</option>
                  <option value="Auto">Auto</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1 block">Vehicle No.</label>
                <input 
                  type="text" 
                  value={form.vehicleNumber}
                  onChange={(e) => setForm({...form, vehicleNumber: e.target.value})}
                  placeholder="AP 16 AB 1234" 
                  className="w-full bg-zinc-900/80 border border-zinc-700 rounded-xl py-3 px-4 text-white text-sm font-medium outline-none focus:border-[#CCFF00] transition-colors uppercase"
                  required
                />
              </div>


            </div>

            <button 
              type="submit"
              disabled={isProcessing}
              className="w-full bg-[#CCFF00] text-black font-black py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-[#bbf000] active:scale-95 transition-all shadow-lg disabled:opacity-70 disabled:cursor-not-allowed mt-8"
            >
              {isProcessing ? <Loader2 className="animate-spin" size={20} /> : "Submit Registration"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
