"use client";
import { useState, useRef } from "react";
import { Search, Plus, Edit2, Trash2, Image as ImageIcon, X } from "lucide-react";
import { useLiveProducts } from "@/hooks/useRealtime";
import { createProduct, updateProduct, deleteProduct, Product } from "@/lib/db";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function AdminProducts() {
  const { products, setProducts, loading } = useLiveProducts();
  const [searchQuery, setSearchQuery] = useState("");
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredProducts = products.filter(product => 
    product.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    product.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      category: "Mains",
      price_250g: 0,
      price_500g: 0,
      price_1kg: 0,
      stock: 0,
      images: [],
      description: "",
      is_active: true
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData(product);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.category) {
      toast.error("Name and Category are required.");
      return;
    }

    const price250 = Number(formData.price_250g) || 0;
    const price500 = Number(formData.price_500g) > 0 ? Number(formData.price_500g) : Math.round(price250 * 1.9);
    const price1kg = Number(formData.price_1kg) > 0 ? Number(formData.price_1kg) : Math.round(price250 * 3.6);

    const payload: Partial<Product> = {
      ...formData,
      price_250g: price250,
      price_500g: price500,
      price_1kg: price1kg,
    };
    
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
        if (setProducts) {
          setProducts(products.map(p => p.id === editingProduct.id ? { ...p, ...payload } as Product : p));
        }
        toast.success("Product updated successfully.");
      } else {
        const newProduct = await createProduct(payload);
        if (setProducts) {
          setProducts([newProduct, ...products]);
        }
        toast.success("New product added.");
      }
      setIsModalOpen(false);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to save product");
    }
  };

  const handleDelete = async () => {
    if (editingProduct) {
      if (confirm(`Are you sure you want to delete ${editingProduct.name}?`)) {
        try {
          await deleteProduct(editingProduct.id);
          // Manually update UI state to avoid relying solely on Realtime
          if (setProducts) {
            setProducts(products.filter(p => p.id !== editingProduct.id));
          }
          toast.success("Product deleted.");
          setIsModalOpen(false);
        } catch (error: any) {
          console.error(error);
          toast.error(error.message || "Failed to delete product");
        }
      }
    }
  };

  const handleAddImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      
      const compressImage = (file: File): Promise<string> => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            const img = new window.Image();
            img.onload = () => {
              const canvas = document.createElement("canvas");
              const MAX_WIDTH = 800;
              const MAX_HEIGHT = 800;
              let width = img.width;
              let height = img.height;

              if (width > height) {
                if (width > MAX_WIDTH) {
                  height *= MAX_WIDTH / width;
                  width = MAX_WIDTH;
                }
              } else {
                if (height > MAX_HEIGHT) {
                  width *= MAX_HEIGHT / height;
                  height = MAX_HEIGHT;
                }
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext("2d");
              ctx?.drawImage(img, 0, 0, width, height);
              resolve(canvas.toDataURL("image/jpeg", 0.7));
            };
            img.src = event.target?.result as string;
          };
          reader.readAsDataURL(file);
        });
      };

      try {
        const compressedImages = await Promise.all(files.map(compressImage));
        
        setFormData((prev) => ({
          ...prev,
          images: [...(prev.images || []), ...compressedImages]
        }));
      } catch (error) {
        console.error("Failed to compress images", error);
        toast.error("Failed to process images");
      }
      
      e.target.value = "";
    }
  };

  const handleRemoveImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images?.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Products Management</h1>
          <p className="text-zinc-500 font-medium mt-1">Manage all products through the Edit portal.</p>
        </div>
        <button 
          onClick={openAddModal}
          className="bg-brand text-black font-bold px-5 py-3 rounded-xl flex items-center gap-2 hover:bg-brand/90 active:scale-95 transition-all shadow-md"
        >
          <Plus size={20} /> Add New Product
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200 mb-6">
        <div className="relative w-full md:w-96">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search products by name or category..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 pl-11 pr-4 text-sm outline-none focus:border-zinc-400 transition-colors"
          />
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredProducts.map((product) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              key={product.id}
              className={`bg-white rounded-[2rem] p-5 shadow-sm border ${product.is_active ? 'border-zinc-200' : 'border-red-200 opacity-75'} relative overflow-hidden flex flex-col`}
            >
              <div className="h-48 w-full rounded-[1.5rem] bg-zinc-100 mb-4 overflow-hidden relative group">
                  {product.images && product.images.length > 0 ? (
                    <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400">No Image</div>
                  )}
                  {!product.is_active && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                      <span className="bg-red-500 text-white font-bold px-3 py-1 rounded-lg text-sm">OUT OF STOCK</span>
                    </div>
                  )}
                </div>

              <div className="mb-4 flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-lg text-zinc-900 leading-tight">{product.name}</h3>
                  <span className="text-xs font-bold bg-zinc-100 text-zinc-600 px-2 py-1 rounded-md shrink-0">{product.category}</span>
                </div>
                <p className="text-sm text-zinc-500 line-clamp-2">{product.description}</p>
                
                <div className="flex gap-2 mt-4 text-center">
                  <div className="flex-1 bg-zinc-50 rounded-xl p-2 border border-zinc-100">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">250g</p>
                    <p className="font-black text-sm text-zinc-900">₹{product.price_250g}</p>
                  </div>
                  <div className="flex-1 bg-zinc-50 rounded-xl p-2 border border-zinc-100">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase">Stock</p>
                    <p className="font-black text-sm text-zinc-900">{product.stock}</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => openEditModal(product)}
                className="w-full py-3 bg-zinc-100 text-zinc-900 font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors"
              >
                <Edit2 size={18} /> Edit Product
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Unified Product Management Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-center p-4 md:p-6 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[2rem] p-6 w-full max-w-2xl shadow-2xl relative my-auto h-max"
          >
            <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-zinc-400 hover:text-zinc-600">
              <X size={24} />
            </button>
            
            <h2 className="text-2xl font-black text-zinc-900 mb-6">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
            
            <div className="space-y-6">
               {/* Basic Details */}
               <div className="flex gap-4 flex-col md:flex-row">
                 <div className="flex-1">
                   <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Product Name</label>
                   <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-4 outline-none focus:border-zinc-400 font-medium" />
                 </div>
                 <div className="w-full md:w-1/3">
                   <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Category</label>
                   <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-4 outline-none focus:border-zinc-400 font-medium">
                     <option>Mains</option>
                     <option>Sides</option>
                     <option>Beverages</option>
                   </select>
                 </div>
               </div>

               <div>
                 <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Description</label>
                 <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2.5 px-4 outline-none focus:border-zinc-400 font-medium resize-none" />
               </div>

               {/* Pricing & Stock */}
               <div>
                 <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Pricing & Inventory</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <span className="text-[10px] text-zinc-500 font-bold block mb-1">250g Price (₹)</span>
                      <input 
                        type="number" 
                        value={formData.price_250g || ""} 
                        onChange={e => {
                          const val = Number(e.target.value);
                          setFormData(prev => ({
                            ...prev,
                            price_250g: val,
                            price_500g: !prev.price_500g ? Math.round(val * 1.9) : prev.price_500g,
                            price_1kg: !prev.price_1kg ? Math.round(val * 3.6) : prev.price_1kg
                          }));
                        }} 
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 outline-none" 
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 font-bold block mb-1">500g Price (₹)</span>
                      <input type="number" value={formData.price_500g || ""} onChange={e => setFormData({...formData, price_500g: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 outline-none" />
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 font-bold block mb-1">1kg Price (₹)</span>
                      <input type="number" value={formData.price_1kg || ""} onChange={e => setFormData({...formData, price_1kg: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 outline-none" />
                    </div>
                   <div>
                     <span className="text-[10px] text-zinc-500 font-bold block mb-1">Stock Qty</span>
                     <input type="number" value={formData.stock || ""} onChange={e => setFormData({...formData, stock: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-3 outline-none" />
                   </div>
                 </div>
               </div>

               {/* Image Management */}
               <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-200">
                 <div className="flex justify-between items-center mb-4">
                   <label className="block text-xs font-bold text-zinc-500 uppercase">Product Images ({formData.images?.length || 0})</label>
                   <input 
                     type="file" 
                     accept="image/png, image/jpeg, image/jpg, image/webp" 
                     multiple 
                     className="hidden" 
                     ref={fileInputRef} 
                     onChange={handleFileChange}
                   />
                   <button onClick={handleAddImageClick} className="text-xs bg-white border border-zinc-200 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 hover:bg-zinc-100 transition-all active:scale-95">
                     <ImageIcon size={14} /> Add Image
                   </button>
                 </div>
                 
                 {formData.images && formData.images.length > 0 ? (
                   <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                     {formData.images.map((img, idx) => (
                       <div key={idx} className="relative w-24 h-24 rounded-xl border border-zinc-200 overflow-hidden shrink-0 group">
                         <img src={img} className="w-full h-full object-cover" />
                         <button onClick={() => handleRemoveImage(idx)} className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                           <Trash2 size={16} />
                         </button>
                         {idx === 0 && <div className="absolute top-1 left-1 bg-brand text-black text-[8px] font-black px-1.5 py-0.5 rounded">MAIN</div>}
                       </div>
                     ))}
                   </div>
                 ) : (
                   <div className="text-center text-sm text-zinc-400 py-4">No images uploaded.</div>
                 )}
               </div>

               {/* Visibility Toggle */}
               <div className="flex items-center gap-3">
                 <input 
                   type="checkbox" 
                   id="activeToggle" 
                   checked={formData.is_active} 
                   onChange={e => setFormData({...formData, is_active: e.target.checked})}
                   className="w-5 h-5 rounded"
                 />
                 <label htmlFor="activeToggle" className="font-bold text-zinc-700 cursor-pointer">Product is Active & Visible</label>
               </div>
            </div>

            <div className="flex justify-between items-center mt-8 pt-6 border-t border-zinc-100">
              {editingProduct ? (
                <button onClick={handleDelete} className="text-red-500 font-bold flex items-center gap-2 hover:bg-red-50 px-4 py-2 rounded-xl transition-colors transition-all active:scale-95">
                  <Trash2 size={18} /> Delete Product
                </button>
              ) : (
                <div></div>
              )}
              
              <div className="flex gap-3">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-bold text-zinc-500 hover:bg-zinc-100 transition-colors">
                  Cancel
                </button>
                <button onClick={handleSave} className="bg-brand text-black px-6 py-2.5 rounded-xl font-black shadow-[0_4px_14px_rgba(204,255,0,0.4)] hover:scale-105 active:scale-95 transition-all">
                  Save Product
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
