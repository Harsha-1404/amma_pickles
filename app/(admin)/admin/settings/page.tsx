"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Store, Phone, MapPin, Truck, Landmark, UploadCloud, Save, Loader2, ToggleLeft, ToggleRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { fetchFeatureFlags, updateFeatureFlag, updateBusinessProfile } from "@/lib/db";
import { useTenantStore } from "@/lib/tenant-store";
import { supabase } from "@/lib/supabase";
import imageCompression from 'browser-image-compression';
import Image from "next/image";

export default function AdminSettings() {
  const { profile, updateProfileLocal } = useTenantStore();
  
  const [isSaving, setIsSaving] = useState(false);
  const [featureFlags, setFeatureFlags] = useState<{id: string, feature_name: string, is_enabled: boolean}[]>([]);
  const [loadingFlags, setLoadingFlags] = useState(true);

  // Form State
  const [name, setName] = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [address, setAddress] = useState("");
  const [themeColor, setThemeColor] = useState("#CCFF00");
  const [slug, setSlug] = useState("");
  
  // Delivery Settings State
  const [deliveryFee, setDeliveryFee] = useState<number>(40);
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState<number>(500);
  const [deliveryRadius, setDeliveryRadius] = useState<number>(5);
  
  // File upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    // Load feature flags
    fetchFeatureFlags().then(data => {
      setFeatureFlags(data);
      setLoadingFlags(false);
    }).catch(err => {
      console.error(err);
      setLoadingFlags(false);
    });
  }, []);

  useEffect(() => {
    // Populate form with global state once loaded
    if (profile) {
      setName(profile.name || "");
      setSupportPhone(profile.support_phone || "");
      setAddress(profile.address || "");
      setThemeColor(profile.theme_color || "#CCFF00");
      setSlug(profile.slug || "");
      setDeliveryFee(profile.delivery_fee ?? 40);
      setFreeDeliveryThreshold(profile.free_delivery_threshold ?? 500);
      setDeliveryRadius(profile.delivery_radius_km ?? 5);
      if (profile.logo_url) {
        setPreviewUrl(profile.logo_url);
      }
    }
  }, [profile]);

  const toggleFlag = async (id: string, current: boolean) => {
    try {
      setFeatureFlags(flags => flags.map(f => f.id === id ? { ...f, is_enabled: !current } : f));
      await updateFeatureFlag(id, !current);
      toast.success("Feature flag updated");
    } catch (error) {
      toast.error("Failed to update feature flag");
      setFeatureFlags(flags => flags.map(f => f.id === id ? { ...f, is_enabled: current } : f));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be smaller than 5MB");
        return;
      }
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      let finalLogoUrl = profile?.logo_url || null;

      if (selectedFile) {
        toast.loading("Compressing image...", { id: "upload" });
        
        // Compress image
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 800,
          useWebWorker: true,
        };
        const compressedFile = await imageCompression(selectedFile, options);
        
        toast.loading("Uploading logo...", { id: "upload" });
        const fileExt = compressedFile.name.split('.').pop();
        const fileName = `logo_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        // Ensure bucket exists or just try to upload
        // Note: The 'branding' bucket must be created in Supabase Dashboard and set to Public
        const { error: uploadError, data } = await supabase.storage
          .from('branding')
          .upload(filePath, compressedFile, { upsert: true });

        if (uploadError) {
          throw new Error("Failed to upload logo: " + uploadError.message);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('branding')
          .getPublicUrl(filePath);
          
        finalLogoUrl = publicUrl;
        toast.success("Logo uploaded successfully", { id: "upload" });
      }

      // Update Database
      toast.loading("Saving profile...", { id: "save" });
      const updatedData = {
        name,
        support_phone: supportPhone,
        address,
        logo_url: finalLogoUrl,
        theme_color: themeColor,
        slug: slug,
        delivery_fee: deliveryFee,
        free_delivery_threshold: freeDeliveryThreshold,
        delivery_radius_km: deliveryRadius
      };
      
      await updateBusinessProfile(updatedData);
      
      // Update global state immediately
      updateProfileLocal(updatedData);
      setSelectedFile(null); // Clear selected file after successful save
      
      toast.success("Business settings saved successfully!", { id: "save" });
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to save settings", { id: "save" });
      toast.dismiss("upload");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto mb-20">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Settings</h1>
        <p className="text-zinc-500 font-medium mt-1">Manage your core business configurations.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        
        {/* Business Settings */}
        <div className="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm border border-zinc-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 text-orange-500 rounded-xl flex items-center justify-center">
              <Store size={20} />
            </div>
            <h2 className="text-xl font-bold text-zinc-900">Business Profile</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Store Domain (Slug)</label>
              <input 
                type="text" 
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Brand Theme Color</label>
              <div className="flex items-center gap-3">
                <div 
                  className="w-12 h-12 rounded-xl border border-zinc-200 overflow-hidden shrink-0 shadow-sm"
                  style={{ backgroundColor: themeColor }}
                >
                  <input 
                    type="color" 
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="w-full h-full opacity-0 cursor-pointer" 
                  />
                </div>
                <input 
                  type="text" 
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900 uppercase" 
                />
              </div>
            </div>

            
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Business Logo</label>
              
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                accept="image/*" 
                className="hidden" 
              />
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:bg-zinc-50 transition-colors cursor-pointer group relative overflow-hidden min-h-[160px]"
              >
                {previewUrl ? (
                  <div className="absolute inset-0 w-full h-full p-4 flex items-center justify-center">
                    <img 
                      src={previewUrl} 
                      alt="Business Logo" 
                      className="max-h-full object-contain drop-shadow-md rounded-xl"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-white font-bold flex items-center gap-2">
                        <UploadCloud size={20} /> Change Logo
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 group-hover:text-zinc-600 mb-3 transition-colors">
                      <UploadCloud size={24} />
                    </div>
                    <p className="font-bold text-zinc-700">Click to upload logo</p>
                    <p className="text-xs text-zinc-500 mt-1">SVG, PNG, JPG or GIF (max. 5MB)</p>
                  </>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Business Name</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Support Phone Number</label>
              <div className="relative">
                <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input 
                  type="tel" 
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                  required
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 pl-11 pr-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900" 
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Business Address</label>
              <div className="relative">
                <MapPin size={18} className="absolute left-4 top-4 text-zinc-400" />
                <textarea 
                  rows={3} 
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 pl-11 pr-4 outline-none focus:border-zinc-400 transition-colors font-medium text-zinc-900 resize-none" 
                />
              </div>
            </div>

          </div>
        </div>

        {/* Order & Payment Settings */}
        <div className="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm border border-zinc-200 opacity-60">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-100 text-green-500 rounded-xl flex items-center justify-center">
              <Landmark size={20} />
            </div>
            <h2 className="text-xl font-bold text-zinc-900">Orders & Payments</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Delivery Fee (₹)</label>
              <div className="relative">
                <Truck size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input 
                  type="number" 
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(parseInt(e.target.value) || 0)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all font-bold text-zinc-900" 
                />
              </div>
              <p className="text-xs text-zinc-400 mt-2">Flat rate applied to orders.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Free Delivery Threshold (₹)</label>
              <input 
                type="number" 
                min="0"
                value={freeDeliveryThreshold}
                onChange={(e) => setFreeDeliveryThreshold(parseInt(e.target.value) || 0)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all font-medium text-zinc-900" 
              />
              <p className="text-xs text-zinc-400 mt-2">Free delivery if subtotal ≥ this amount.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Max Delivery Radius (KM)</label>
              <input 
                type="number" 
                min="0"
                value={deliveryRadius}
                onChange={(e) => setDeliveryRadius(parseInt(e.target.value) || 0)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all font-medium text-zinc-900" 
              />
              <p className="text-xs text-zinc-400 mt-2">Limits checkout to addresses within this radius.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Store UPI ID</label>
              <input type="text" defaultValue="ammapickles@okhdfcbank" disabled className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 transition-all transition-colors font-medium text-zinc-900" />
              <p className="text-xs text-zinc-400 mt-2">For manual QR payments during delivery.</p>
            </div>

          </div>
        </div>

        {/* Global Feature Flags */}
        <div className="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm border border-zinc-200 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-bl-[100px] pointer-events-none" />
          <div className="flex items-center gap-3 mb-6 relative">
            <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
              <Sparkles size={20} />
            </div>
            <h2 className="text-xl font-bold text-zinc-900">Global Feature Flags</h2>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-zinc-500 mb-6">Instantly enable or disable core features across the entire platform without requiring a new deployment.</p>
            
            {loadingFlags ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-zinc-400" /></div>
            ) : featureFlags.length === 0 ? (
              <p className="text-sm text-zinc-400">No feature flags found in database.</p>
            ) : (
              featureFlags.map((flag) => (
                <div key={flag.id} className="flex items-center justify-between p-4 bg-zinc-50 rounded-2xl border border-zinc-200">
                  <div>
                    <h3 className="font-bold text-zinc-900 capitalize">{flag.feature_name.replace(/_/g, ' ')}</h3>
                    <p className="text-xs text-zinc-500 mt-1">
                      {flag.feature_name === 'enable_promotions' && "Controls the entire Promotion Engine V1.0."}
                      {flag.feature_name === 'enable_referrals' && "Controls the customer referral and reward system."}
                      {flag.feature_name === 'enable_loyalty' && "Controls the loyalty points earning mechanism."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFlag(flag.id, flag.is_enabled)}
                    className="flex-shrink-0 transition-transform active:scale-95"
                  >
                    {flag.is_enabled ? (
                      <ToggleRight size={40} className="text-brand" />
                    ) : (
                      <ToggleLeft size={40} className="text-zinc-300" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-4">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={isSaving}
            type="submit"
            className="bg-zinc-900 text-brand font-black px-8 py-4 rounded-xl flex items-center gap-3 shadow-xl hover:bg-zinc-800 transition-colors disabled:opacity-80"
          >
            {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
            {isSaving ? "Saving Config..." : "Save Settings"}
          </motion.button>
        </div>

      </form>
    </div>
  );
}
