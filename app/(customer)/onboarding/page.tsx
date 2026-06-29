"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Navigation, User, Phone, Loader2, ArrowRight, Building, Map, Settings } from "lucide-react";
import { useAuthStore, StructuredAddress } from "@/lib/auth-store";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { reverseGeocode } from "@/lib/geocoding";
import { useLocation } from "@/hooks/useLocation";

export default function CustomerOnboarding() {
  const router = useRouter();
  const { name: initialName, updateProfile, logout } = useAuthStore();

  const [name, setName] = useState(initialName || "");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState<StructuredAddress>({
    houseNo: "",
    street: "",
    locality: "",
    city: "",
    district: "",
    state: "",
    pincode: ""
  });
  
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { state: locationState, getLocation, openSettings } = useLocation();

  const handleGetLocation = async () => {
    setIsLocating(true);
    try {
      const result = await getLocation();
      if (result) {
        setLatitude(result.latitude);
        setLongitude(result.longitude);
        try {
          const structuredAddress = await reverseGeocode(result.latitude, result.longitude);
          setAddress(structuredAddress);
          toast.success("Location found and address auto-filled!");
        } catch (error) {
          toast.error("Failed to auto-detect address. Please fill manually.");
        }
      }
    } finally {
      setIsLocating(false);
    }
  };

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !address.locality || !address.city || !address.pincode) {
      toast.error("Please fill out all required fields.");
      return;
    }

    setIsSaving(true);
    
    const finalLat = latitude || 16.5062; // Vijayawada fallback
    const finalLng = longitude || 80.6480;

    try {
      await updateProfile({
        name,
        phone,
        address,
        latitude: finalLat,
        longitude: finalLng
      });
      
      toast.success("Profile setup complete!");
      // Adding a small delay to let Zustand finish propagating its state changes
      setTimeout(() => {
        router.push("/pickles");
      }, 500);
    } catch (error) {
      toast.error("Failed to save profile. Please try again.");
      setIsSaving(false);
    }
  };

  const updateAddressField = (field: keyof StructuredAddress, value: string) => {
    setAddress(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex flex-col font-sans p-6 pb-24 relative overflow-hidden">
      
      {/* Decorative Blob */}
      <div className="absolute top-[-10%] right-[-10%] w-72 h-72 bg-[#CCFF00] rounded-full blur-[100px] opacity-40"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-12 mb-8 relative z-10"
      >
        <div className="w-16 h-16 bg-zinc-900 text-[#CCFF00] rounded-2xl flex items-center justify-center font-black text-3xl shadow-xl mb-6">
          A
        </div>
        <h1 className="text-3xl font-black text-zinc-900 leading-tight">Complete Your <br/>Profile</h1>
        <p className="text-zinc-500 font-medium mt-2">Just a few details before you can start ordering Amma Pickles.</p>
      </motion.div>

      <form onSubmit={handleCompleteSetup} className="space-y-5 relative z-10">
        
        {/* Name */}
        <div>
          <label className="block text-xs font-bold text-zinc-600 uppercase mb-2 ml-1">Full Name</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <User size={18} className="text-zinc-400" />
            </div>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe" 
              className="w-full bg-white shadow-sm border border-zinc-200 rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:border-zinc-400 focus:shadow-md transition-all font-medium"
            />
          </div>
        </div>

        {/* Phone */}
        <div>
          <label className="block text-xs font-bold text-zinc-600 uppercase mb-2 ml-1">Phone Number</label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Phone size={18} className="text-zinc-400" />
            </div>
            <input 
              type="tel" 
              value={phone}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                if (val.length <= 10) setPhone(val);
              }}
              placeholder="e.g. 9876543210" 
              maxLength={10}
              className="w-full bg-white shadow-sm border border-zinc-200 rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:border-zinc-400 focus:shadow-md transition-all font-medium"
            />
          </div>
          <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider mt-1.5 ml-1">
            * Please enter your phone number carefully
          </p>
        </div>

        {/* Location Auto-detect */}
        <div className="pt-2 space-y-2">
          <button 
            type="button"
            onClick={handleGetLocation}
            disabled={isLocating || locationState === 'permanently_denied'}
            className="w-full bg-blue-50 border border-blue-100 text-blue-600 font-bold rounded-2xl py-3.5 flex items-center justify-center gap-2 hover:bg-blue-100 active:scale-95 transition-all shadow-sm disabled:opacity-70 disabled:active:scale-100"
          >
            {isLocating ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Navigation size={18} />
            )}
            {isLocating 
              ? locationState === 'requesting_permission' 
                ? "Requesting Permission..." 
                : "Detecting Location..." 
              : "Use My Current Location"}
          </button>

          {/* Permanently denied — Open App Settings */}
          {locationState === 'permanently_denied' && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-center">
              <p className="text-sm font-semibold text-red-700 mb-2">
                Location permission has been permanently denied.
              </p>
              <button
                type="button"
                onClick={openSettings}
                className="inline-flex items-center gap-2 bg-red-600 text-white font-bold text-sm px-4 py-2 rounded-xl hover:bg-red-700 active:scale-95 transition-all"
              >
                <Settings size={15} /> Open App Settings
              </button>
            </div>
          )}

          {/* Denied once — show retry option */}
          {locationState === 'denied' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
              <p className="text-sm font-medium text-amber-800">
                Location permission is required to auto-detect your address. Please grant permission when asked.
              </p>
            </div>
          )}
        </div>

        {/* Address Form */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-zinc-200 space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-2 mb-2">
            <MapPin size={18} className="text-[#CCFF00]" /> Delivery Address
          </h3>
          
          <div className="grid grid-cols-1 gap-4">
            <input 
              type="text" 
              value={address.houseNo}
              onChange={(e) => updateAddressField('houseNo', e.target.value)}
              placeholder="House No / Flat No" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
            />
            
            <input 
              type="text" 
              value={address.street}
              onChange={(e) => updateAddressField('street', e.target.value)}
              placeholder="Street / Road" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
            />
            
            <input 
              type="text" 
              value={address.locality}
              onChange={(e) => updateAddressField('locality', e.target.value)}
              placeholder="Village / Locality" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
            />

            <div className="grid grid-cols-2 gap-4">
              <input 
                type="text" 
                value={address.city}
                onChange={(e) => updateAddressField('city', e.target.value)}
                placeholder="Town / City" 
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
              />
              <input 
                type="text" 
                value={address.pincode}
                onChange={(e) => updateAddressField('pincode', e.target.value)}
                placeholder="PIN Code" 
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input 
                type="text" 
                value={address.district}
                onChange={(e) => updateAddressField('district', e.target.value)}
                placeholder="District" 
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
              />
              <input 
                type="text" 
                value={address.state}
                onChange={(e) => updateAddressField('state', e.target.value)}
                placeholder="State" 
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors text-sm font-medium"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={isSaving}
          className="w-full bg-zinc-900 text-[#CCFF00] font-black text-lg rounded-2xl py-4 mt-8 flex items-center justify-center gap-2 shadow-xl disabled:opacity-80 transition-all"
        >
          {isSaving ? <Loader2 size={24} className="animate-spin" /> : "Complete Setup"} 
          {!isSaving && <ArrowRight size={20} />}
        </motion.button>
        
        {/* Logout / Switch Account */}
        <button
          type="button"
          onClick={() => {
            logout();
            router.push("/login");
          }}
          className="w-full text-zinc-500 font-semibold text-sm py-4 mt-2 hover:text-zinc-800 transition-colors"
        >
          Want to use a different account? Log out
        </button>
      </form>
    </div>
  );
}
