"use client";
import { motion } from "framer-motion";
import { User, Phone, MapPin, Navigation, Edit2, LogOut, Package, ArrowRight, Clock, CheckCircle2, RotateCcw, X, Save, Loader2, Settings } from "lucide-react";
import { useAuthStore, StructuredAddress } from "@/lib/auth-store";
import { useLiveOrders } from "@/hooks/useRealtime";
import { updateUserProfile } from "@/lib/db";
import { useCartStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { reverseGeocode, formatAddress } from "@/lib/geocoding";
import { useLocation } from "@/hooks/useLocation";

export default function ProfileView() {
  const router = useRouter();
  const { name, phone, address, latitude, longitude, email, user_id, updateProfile, logout } = useAuthStore();
  const { orders, loading } = useLiveOrders();
  const { addItem } = useCartStore();
  const [isLocating, setIsLocating] = useState(false);
  const { state: locationState, getLocation, openSettings } = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  
  const getDefaultAddress = (): StructuredAddress => {
    if (!address) return { houseNo: "", street: "", locality: "", city: "", district: "", state: "", pincode: "" };
    if (typeof address === "object") return address;
    try {
      const parsed = JSON.parse(address);
      if (parsed && typeof parsed === "object" && parsed.city) return parsed;
    } catch {}
    return { houseNo: "", street: "", locality: address as string, city: "", district: "", state: "", pincode: "" };
  };

  const [editForm, setEditForm] = useState({
    name: name || "",
    phone: phone || "",
    address: getDefaultAddress(),
    latitude: latitude || 16.5062,
    longitude: longitude || 80.6480,
  });

  // Re-sync edit form when real data changes (or on mount)
  useEffect(() => {
    if (!isEditing) {
      setEditForm({
        name: name || "",
        phone: phone || "",
        address: getDefaultAddress(),
        latitude: latitude || 16.5062,
        longitude: longitude || 80.6480,
      });
    }
  }, [name, phone, address, latitude, longitude, isEditing]);

  const handleLogout = () => {
    logout();
    router.push("/login");
    toast.success("Logged out successfully");
  };

  const handleOrderAgain = (order: any) => {
    order.order_items.forEach((item: any) => {
      addItem({
        productId: item.product_id,
        name: item.product_name,
        image: "", // TODO: Get image if needed, or leave blank
        weight: item.weight,
        price: item.price,
        quantity: item.quantity,
      });
    });
    toast.success("Items added to cart!");
    router.push("/cart");
  };

  const handleSave = async () => {
    if (!editForm.name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }
    
    // Basic phone validation (digits, min 10)
    const phoneDigits = editForm.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      toast.error("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!editForm.address.locality || !editForm.address.city || !editForm.address.pincode) {
      toast.error("Please fill in locality, city, and pincode.");
      return;
    }

    updateProfile({
      name: editForm.name,
      phone: editForm.phone,
      address: editForm.address,
      latitude: editForm.latitude,
      longitude: editForm.longitude,
    });
    
    if (user_id) {
      try {
        await updateUserProfile(user_id, {
          name: editForm.name,
          phone: editForm.phone,
          address: editForm.address,
        });
        toast.success("Profile Updated Successfully");
      } catch (e: any) {
        console.error(e);
        toast.error("Failed to update profile on server");
      }
    } else {
      toast.success("Profile Updated Locally");
    }
    
    setIsEditing(false);
  };

  const handleGetLocation = async () => {
    setIsLocating(true);
    try {
      const result = await getLocation();
      if (result) {
        try {
          const structuredAddress = await reverseGeocode(result.latitude, result.longitude);
          setEditForm(prev => ({
            ...prev,
            latitude: result.latitude,
            longitude: result.longitude,
            address: structuredAddress
          }));
          toast.success("Location updated!");
        } catch (error) {
          toast.error("Failed to reverse geocode location.");
        }
      }
    } finally {
      setIsLocating(false);
    }
  };

  const myOrders = orders.filter((o: any) => o.customer_id === user_id);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-yellow-100 text-yellow-700';
      case 'Confirmed': return 'bg-blue-100 text-blue-700';
      case 'Assigned': return 'bg-indigo-100 text-indigo-700';
      case 'Picked Up': return 'bg-orange-100 text-orange-700';
      case 'Delivered': return 'bg-green-100 text-green-700';
      case 'Cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-zinc-100 text-zinc-700';
    }
  };

  const updateAddressField = (field: keyof StructuredAddress, value: string) => {
    setEditForm(prev => ({ ...prev, address: { ...prev.address, [field]: value } }));
  };

  return (
    <div className="px-6 pt-6 font-sans">
      
      {/* Profile Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 flex items-center gap-4 mb-6 relative overflow-hidden"
      >
        <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-black text-2xl shrink-0">
          {editForm.name ? editForm.name.charAt(0).toUpperCase() : "U"}
        </div>
        <div className="flex-1">
          {isEditing ? (
            <input 
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Your Name"
              className="w-full text-xl font-black text-zinc-900 leading-tight bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-1 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
            />
          ) : (
            <h2 className="text-xl font-black text-zinc-900 leading-tight">{name || "Customer"}</h2>
          )}
          <p className="text-sm text-zinc-500 font-medium mt-1">Verified Customer</p>
        </div>
        
        {!isEditing && (
          <button 
            onClick={() => setIsEditing(true)}
            className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 transition-colors active:scale-95"
          >
            <Edit2 size={16} />
          </button>
        )}
      </motion.div>

      {/* Edit Controls */}
      {isEditing && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="flex gap-3 mb-6"
        >
          <button 
            onClick={handleSave}
            className="flex-1 bg-zinc-900 text-white font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-zinc-800 active:scale-95 transition-all shadow-sm"
          >
            <Save size={18} /> Save Changes
          </button>
          <button 
            onClick={() => setIsEditing(false)}
            className="w-14 bg-red-50 text-red-500 font-bold rounded-2xl flex items-center justify-center hover:bg-red-100 active:scale-95 transition-all shadow-sm"
          >
            <X size={20} />
          </button>
        </motion.div>
      )}

      {/* Contact Info */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={`bg-white rounded-[2rem] p-6 shadow-sm border space-y-6 mb-8 transition-colors ${isEditing ? 'border-brand' : 'border-zinc-100'}`}
      >
        <h3 className="font-bold text-zinc-900">Contact Information</h3>
        
        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 shrink-0">
            <Phone size={18} />
          </div>
          <div className="flex-1 border-b border-zinc-100 pb-4">
            <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mb-1">Phone Number</p>
            {isEditing ? (
              <>
                <input 
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    if (val.length <= 10) setEditForm(prev => ({ ...prev, phone: val }));
                  }}
                  placeholder="e.g. 9876543210"
                  maxLength={10}
                  className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                />
                <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider mt-1.5 ml-1">
                  * Please enter your phone number carefully
                </p>
              </>
            ) : (
              <p className="font-semibold text-zinc-900">{phone || "Not provided"}</p>
            )}
          </div>
        </div>

        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-500 shrink-0 mt-1">
            <MapPin size={18} />
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-start mb-2">
              <p className="text-xs text-zinc-400 font-bold uppercase tracking-wider mt-1">Delivery Address</p>
              {isEditing && (
                <div className="flex flex-col items-end gap-1">
                  <button 
                    onClick={handleGetLocation}
                    disabled={isLocating || locationState === 'permanently_denied'}
                    className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-blue-100 transition-colors disabled:opacity-70 transition-all active:scale-95"
                  >
                    {isLocating ? <Loader2 size={12} className="animate-spin" /> : <Navigation size={12} />} 
                    {isLocating ? (locationState === 'requesting_permission' ? 'Requesting...' : 'Locating...') : 'Update Location'}
                  </button>
                  {locationState === 'permanently_denied' && (
                    <button
                      onClick={openSettings}
                      className="text-xs font-bold bg-red-50 text-red-600 px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-red-100 transition-colors transition-all active:scale-95"
                    >
                      <Settings size={12} /> Open Settings
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {isEditing ? (
              <div className="grid grid-cols-1 gap-2 mt-2">
                <input 
                  type="text" 
                  value={editForm.address.houseNo}
                  onChange={(e) => updateAddressField('houseNo', e.target.value)}
                  placeholder="House No / Flat No" 
                  className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                />
                <input 
                  type="text" 
                  value={editForm.address.street}
                  onChange={(e) => updateAddressField('street', e.target.value)}
                  placeholder="Street / Road" 
                  className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                />
                <input 
                  type="text" 
                  value={editForm.address.locality}
                  onChange={(e) => updateAddressField('locality', e.target.value)}
                  placeholder="Village / Locality" 
                  className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    type="text" 
                    value={editForm.address.city}
                    onChange={(e) => updateAddressField('city', e.target.value)}
                    placeholder="Town / City" 
                    className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                  />
                  <input 
                    type="text" 
                    value={editForm.address.pincode}
                    onChange={(e) => updateAddressField('pincode', e.target.value)}
                    placeholder="PIN Code" 
                    className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    type="text" 
                    value={editForm.address.district}
                    onChange={(e) => updateAddressField('district', e.target.value)}
                    placeholder="District" 
                    className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                  />
                  <input 
                    type="text" 
                    value={editForm.address.state}
                    onChange={(e) => updateAddressField('state', e.target.value)}
                    placeholder="State" 
                    className="w-full font-semibold text-zinc-900 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 outline-none focus:border-zinc-400 focus:bg-white transition-colors"
                  />
                </div>
              </div>
            ) : (
              <p className="font-semibold text-zinc-900 leading-snug">
                {formatAddress(address)}
              </p>
            )}
          </div>
        </div>
      </motion.div>

      {/* My Orders */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-8"
      >
        <h3 className="font-black text-xl text-zinc-900 mb-4 flex items-center gap-2">
          <Package size={22} className="text-brand" />
          My Orders
        </h3>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : myOrders.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-8 text-center border border-zinc-100 shadow-sm flex flex-col items-center">
            <div className="relative w-32 h-32 mb-4">
              <motion.div 
                animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 bg-brand rounded-full blur-[20px] opacity-20"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Package size={64} className="text-zinc-200 stroke-1" />
              </div>
            </div>
            <h3 className="text-xl font-black text-zinc-900 tracking-tight">No orders yet</h3>
            <p className="text-zinc-500 mt-2 mb-6 max-w-[200px] text-sm font-medium">
              You haven't ordered any of our delicious items yet!
            </p>
            <Link href="/products" className="px-8 py-3 bg-zinc-900 text-brand rounded-full font-black text-sm shadow-md hover:scale-105 active:scale-95 transition-all">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {myOrders.map((order, index) => (
              <motion.div 
                key={order.id} 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1, type: "spring", stiffness: 300, damping: 25 }}
                className="bg-white rounded-[2rem] p-5 shadow-sm border border-zinc-100"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className="text-xs text-zinc-500 font-medium">Order ID</span>
                    <p className="font-black text-zinc-900">#{order.id}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${getStatusColor(order.status)}`}>
                    {order.status === 'Pending' && <Clock size={12} />}
                    {order.status === 'Delivered' && <CheckCircle2 size={12} />}
                    {order.status}
                  </div>
                </div>
                
                <div className="flex justify-between items-center mb-5 pb-4 border-b border-zinc-100">
                  <div>
                    <span className="text-xs text-zinc-500 font-medium">Date</span>
                    <p className="font-bold text-zinc-800 text-sm">{new Date(order.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-zinc-500 font-medium">Total Amount</span>
                    <p className="font-black text-zinc-900 text-lg">₹{order.total_amount}</p>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Link href={`/orders/detail?id=${order.id}`} className="flex-1 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 text-xs font-bold py-2.5 rounded-xl transition-colors text-center flex items-center justify-center active:scale-95">
                    View Details
                  </Link>
                  
                  {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                    <Link href={`/orders/track?id=${order.id}`} className="flex-1 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold py-2.5 rounded-xl transition-colors text-center flex items-center justify-center gap-1 active:scale-95">
                      Track Order <ArrowRight size={14} />
                    </Link>
                  )}
                  
                  <motion.button 
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleOrderAgain(order)}
                    className="flex-none bg-brand hover:bg-brand/90 text-black w-10 h-10 rounded-xl transition-colors flex items-center justify-center shadow-sm"
                  >
                    <RotateCcw size={16} />
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Logout */}
      <motion.button 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        onClick={handleLogout}
        className="w-full bg-red-50 text-red-500 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-100 active:scale-95 transition-all mb-8"
      >
        <LogOut size={20} />
        Logout
      </motion.button>
      
    </div>
  );
}
