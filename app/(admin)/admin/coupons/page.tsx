"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, Loader2, Ticket, CheckCircle2, XCircle, Trash2, Calendar, Users, MapPin, CreditCard, ChevronDown } from "lucide-react";
import { useLivePromotions, useLiveProducts } from "@/hooks/useRealtime";
import { createPromotion, updatePromotion, deletePromotion, Promotion } from "@/lib/db";
import { toast } from "sonner";

const toLocalISOString = (isoString?: string | null) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  const localDate = new Date(date.getTime() - offset);
  return localDate.toISOString().slice(0, 16);
};

export default function AdminPromotions() {
  const { promotions, loading } = useLivePromotions();
  const { products } = useLiveProducts();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [advancedTab, setAdvancedTab] = useState<'basic' | 'targeting' | 'scheduling'>('basic');

  const [newPromo, setNewPromo] = useState<Partial<Promotion>>({
    code: "",
    priority: 0,
    discount_amount: 0,
    min_order: 0,
    max_discount: 0,
    usage_limit: null,
    per_customer_limit: 1,
    start_date: null,
    expiry_date: null,
    status: 'Active',
    discount_type: 'amount',
    scope: 'entire_cart',
    time_config: {},
    location_config: { cities: [] },
    payment_config: { methods: [] },
    segment_config: 'all',
    bogo_config: {},
    applicable_product_ids: [],
    applicable_categories: [],
    is_first_order_only: false
  });

  const filteredPromotions = promotions.filter(p => 
    p.code.toLowerCase().includes(searchQuery.toLowerCase()) && !p.is_archived
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromo.code || (newPromo.discount_type !== 'free_delivery' && newPromo.discount_type !== 'bogo' && !newPromo.discount_amount)) {
      toast.error("Please fill in code and discount value");
      return;
    }
    
    setSavingId(editingId || "new");
    try {
      if (editingId) {
        await updatePromotion(editingId, {
          ...newPromo,
          code: newPromo.code?.toUpperCase()
        });
        toast.success("Promotion updated successfully!");
      } else {
        await createPromotion({
          ...newPromo,
          code: newPromo.code?.toUpperCase(),
          used_count: 0,
          is_archived: false,
          is_hidden: false
        } as Partial<Promotion>);
        toast.success("Promotion created successfully!");
      }
      setIsAdding(false);
      setEditingId(null);
      resetForm();
    } catch (e: any) {
      toast.error(e.message || "Failed to save promotion");
    } finally {
      setSavingId(null);
    }
  };

  const resetForm = () => {
    setNewPromo({ 
      code: "", priority: 0, discount_amount: 0, min_order: 0, max_discount: 0, 
      usage_limit: null, per_customer_limit: 1, start_date: null, expiry_date: null, status: 'Active',
      discount_type: 'amount', scope: 'entire_cart', time_config: {}, location_config: { cities: [] },
      payment_config: { methods: [] }, segment_config: 'all', bogo_config: {},
      applicable_product_ids: [], applicable_categories: [], is_first_order_only: false 
    });
    setAdvancedTab('basic');
  };

  const handleEditClick = (promo: Promotion) => {
    setNewPromo({ ...promo });
    setEditingId(promo.id);
    setIsAdding(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (promo: Promotion) => {
    setSavingId(promo.id);
    try {
      const newStatus = promo.status === 'Active' ? 'Paused' : 'Active';
      await updatePromotion(promo.id, { status: newStatus });
      toast.success(`Promotion ${newStatus}`);
    } catch (e: any) {
      toast.error("Failed to update status");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to archive this promotion?")) return;
    setSavingId(id);
    try {
      await deletePromotion(id);
      toast.success("Promotion archived");
    } catch (e: any) {
      toast.error("Failed to archive promotion");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="animate-spin text-zinc-400 w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto mb-20">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Campaigns & Promotions</h1>
          <p className="text-zinc-500 font-medium mt-1">Manage AI-ready discounts, BOGO, and targeting.</p>
        </div>
        <button 
          onClick={() => {
            setEditingId(null);
            resetForm();
            setIsAdding(true);
          }}
          className="bg-zinc-900 text-brand px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors shadow-lg"
        >
          <Plus size={20} /> Build Promotion
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-8"
          >
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-zinc-200">
              <div className="flex items-center justify-between mb-6 border-b border-zinc-100 pb-4">
                <h2 className="text-xl font-black text-zinc-900">{editingId ? 'Edit Promotion' : 'New Promotion'}</h2>
                <button onClick={() => setIsAdding(false)} className="text-zinc-400 hover:text-zinc-600 transition-colors">
                  <XCircle size={24} />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-4 mb-6 overflow-x-auto pb-2">
                <button onClick={() => setAdvancedTab('basic')} className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors ${advancedTab === 'basic' ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}>Basic Details</button>
                <button onClick={() => setAdvancedTab('targeting')} className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors ${advancedTab === 'targeting' ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}>Audience Targeting</button>
                <button onClick={() => setAdvancedTab('scheduling')} className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-colors ${advancedTab === 'scheduling' ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}>Scheduling & Priority</button>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
                
                {advancedTab === 'basic' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Code</label>
                      <input type="text" required placeholder="e.g. SUMMER50" value={newPromo.code} onChange={e => setNewPromo({...newPromo, code: e.target.value.toUpperCase()})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-bold text-zinc-900 outline-none focus:border-zinc-900 transition-colors uppercase" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Discount Type</label>
                      <select value={newPromo.discount_type} onChange={e => setNewPromo({...newPromo, discount_type: e.target.value as any})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors">
                        <option value="amount">Fixed Amount (₹)</option>
                        <option value="percentage">Percentage (%)</option>
                        <option value="free_delivery">Free Delivery</option>
                        <option value="bogo">Buy One Get One (BOGO)</option>
                      </select>
                    </div>

                    {newPromo.discount_type !== 'free_delivery' && newPromo.discount_type !== 'bogo' && (
                      <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Discount Value</label>
                        <input type="number" required min="1" value={newPromo.discount_amount} onChange={e => setNewPromo({...newPromo, discount_amount: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-bold text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                      </div>
                    )}
                    
                    {newPromo.discount_type === 'percentage' && (
                      <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Max Discount (₹) <span className="text-zinc-400 font-normal">(Optional)</span></label>
                        <input type="number" min="0" value={newPromo.max_discount || ''} onChange={e => setNewPromo({...newPromo, max_discount: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Minimum Order Value (₹)</label>
                      <input type="number" min="0" value={newPromo.min_order} onChange={e => setNewPromo({...newPromo, min_order: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Scope</label>
                      <select value={newPromo.scope} onChange={e => setNewPromo({...newPromo, scope: e.target.value as any})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors">
                        <option value="entire_cart">Entire Cart</option>
                        <option value="specific_products">Specific Products</option>
                        <option value="specific_categories">Specific Categories</option>
                      </select>
                    </div>

                    {newPromo.scope === 'specific_products' && (
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Select Products</label>
                        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto bg-zinc-50 border border-zinc-200 rounded-xl p-3">
                          {products.map(p => {
                            const isSelected = newPromo.applicable_product_ids?.includes(p.id);
                            return (
                              <button
                                type="button"
                                key={p.id}
                                onClick={() => {
                                  const list = newPromo.applicable_product_ids || [];
                                  if (isSelected) {
                                    setNewPromo({...newPromo, applicable_product_ids: list.filter(id => id !== p.id)});
                                  } else {
                                    setNewPromo({...newPromo, applicable_product_ids: [...list, p.id]});
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isSelected ? 'bg-orange-500 text-white' : 'bg-white text-zinc-600 border border-zinc-200 hover:border-orange-500'}`}
                              >
                                {p.name}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {advancedTab === 'targeting' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Customer Segment</label>
                      <select value={newPromo.segment_config || 'all'} onChange={e => setNewPromo({...newPromo, segment_config: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors">
                        <option value="all">All Customers</option>
                        <option value="new_user">New Users Only</option>
                        <option value="returning">Returning Customers</option>
                        <option value="vip">VIP Customers</option>
                      </select>
                    </div>
                    
                    <div className="flex items-center">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" checked={newPromo.is_first_order_only} onChange={e => setNewPromo({...newPromo, is_first_order_only: e.target.checked})} className="w-5 h-5 accent-orange-500 rounded" />
                        <span className="font-bold text-zinc-700">Strictly First Order Only</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Payment Methods <span className="text-zinc-400 font-normal">(Leave empty for all)</span></label>
                      <input type="text" placeholder="e.g. UPI, COD (comma separated)" value={newPromo.payment_config?.methods?.join(', ') || ''} onChange={e => setNewPromo({...newPromo, payment_config: { methods: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Target Cities <span className="text-zinc-400 font-normal">(Leave empty for all)</span></label>
                      <input type="text" placeholder="e.g. Bengaluru, Hyderabad" value={newPromo.location_config?.cities?.join(', ') || ''} onChange={e => setNewPromo({...newPromo, location_config: { cities: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                  </div>
                )}

                {advancedTab === 'scheduling' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Priority (0-1000)</label>
                      <input type="number" min="0" value={newPromo.priority} onChange={e => setNewPromo({...newPromo, priority: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                      <p className="text-xs text-zinc-500 mt-1">Higher priority wins when multiple promotions apply.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Per Customer Limit</label>
                      <input type="number" min="1" value={newPromo.per_customer_limit} onChange={e => setNewPromo({...newPromo, per_customer_limit: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Start Date</label>
                      <input type="datetime-local" value={toLocalISOString(newPromo.start_date)} onChange={e => setNewPromo({...newPromo, start_date: e.target.value ? new Date(e.target.value).toISOString() : null})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-500 uppercase mb-2">Expiry Date</label>
                      <input type="datetime-local" value={toLocalISOString(newPromo.expiry_date)} onChange={e => setNewPromo({...newPromo, expiry_date: e.target.value ? new Date(e.target.value).toISOString() : null})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 font-medium text-zinc-900 outline-none focus:border-zinc-900 transition-colors" />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-6 border-t border-zinc-100">
                  <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-3 rounded-xl font-bold text-zinc-600 hover:bg-zinc-100 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" disabled={!!savingId} className="bg-zinc-900 text-brand px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-zinc-800 transition-colors disabled:opacity-70 transition-all active:scale-95">
                    {savingId ? <Loader2 size={20} className="animate-spin" /> : <CheckCircle2 size={20} />}
                    {editingId ? "Update" : "Launch Promotion"}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by code..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-10 pr-4 outline-none focus:border-zinc-400 transition-colors text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="text-left py-4 px-6 font-bold text-xs text-zinc-500 uppercase tracking-wider">Promotion</th>
                <th className="text-left py-4 px-6 font-bold text-xs text-zinc-500 uppercase tracking-wider">Discount</th>
                <th className="text-left py-4 px-6 font-bold text-xs text-zinc-500 uppercase tracking-wider">Targeting</th>
                <th className="text-center py-4 px-6 font-bold text-xs text-zinc-500 uppercase tracking-wider">Usage</th>
                <th className="text-center py-4 px-6 font-bold text-xs text-zinc-500 uppercase tracking-wider">Status</th>
                <th className="text-right py-4 px-6 font-bold text-xs text-zinc-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredPromotions.map((promo) => (
                <tr key={promo.id} className="hover:bg-zinc-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center flex-shrink-0">
                        <Ticket size={20} />
                      </div>
                      <div>
                        <p className="font-black text-zinc-900 tracking-wide">{promo.code}</p>
                        <p className="text-xs text-zinc-500 font-medium">Priority: {promo.priority}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <p className="font-bold text-zinc-900">
                      {promo.discount_type === 'free_delivery' ? 'Free Delivery' : 
                       promo.discount_type === 'bogo' ? 'BOGO' :
                       promo.discount_type === 'percentage' ? `${promo.discount_amount}% OFF` :
                       `₹${promo.discount_amount} OFF`}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">Min ₹{promo.min_order}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-600 px-2 py-1 rounded text-[10px] font-bold uppercase">
                      <Users size={12} /> {promo.segment_config}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <p className="font-bold text-zinc-900">{promo.used_count}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">/ {promo.usage_limit || '∞'}</p>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <button 
                      onClick={() => handleToggleStatus(promo)}
                      disabled={savingId === promo.id}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${promo.status === 'Active' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'}`}
                    >
                      {savingId === promo.id ? <Loader2 size={12} className="animate-spin inline" /> : promo.status}
                    </button>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleEditClick(promo)}
                        className="p-2 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(promo.id)}
                        className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              
              {filteredPromotions.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Ticket className="mx-auto h-12 w-12 text-zinc-300 mb-3" />
                    <p className="text-zinc-500 font-medium">No active promotions found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
