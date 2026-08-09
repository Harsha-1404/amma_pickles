"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { EmptyState } from "@/components/ui/EmptyState";
import { Search, Plus, User, Bell, ShoppingBag, Home, PackageOpen } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/lib/store";
import { useLiveProducts } from "@/hooks/useRealtime";
import { toast } from "sonner";
import { usePathname } from "next/navigation";

const categories = ["All", "Mains", "Sides", "Beverages"];

export default function CatalogView() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  const addItem = useCartStore((state) => state.addItem);
  const items = useCartStore((state) => state.items);
  const totalItems = items.reduce((total, item) => total + item.quantity, 0);
  const pathname = usePathname();

  const { products, loading } = useLiveProducts();

  const filteredProducts = products.filter((p) => {
    const matchesCategory = activeCategory === "All" || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (e: React.MouseEvent, product: any) => {
    e.preventDefault(); 
    addItem({
      productId: product.id,
      name: product.name,
      image: product.images?.[0] || "",
      weight: "250g",
      price: product.price_250g,
      quantity: 1,
    });
    toast.success(`${product.name} added to cart!`);
  };

  return (
    <div className="min-h-screen bg-[#F2F1E8] text-zinc-900 pb-24 font-sans">


      {/* Floating minimalist Search input */}
      <div className="px-6 mb-8 max-w-7xl mx-auto pt-6">
        <div 
          className="bg-white rounded-full flex items-center px-5 py-4 shadow-sm cursor-text hover:shadow-md transition-shadow"
          onClick={() => searchInputRef.current?.focus()}
        >
          <Search size={20} className="text-zinc-400 mr-3" />
          <input 
            ref={searchInputRef}
            type="text" 
            placeholder="Search menu..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none w-full text-zinc-800 placeholder:text-zinc-400 font-medium"
          />
        </div>
      </div>

      {/* Location / Store info */}
      <div className="px-6 mb-8 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-3 bg-white rounded-full pr-5 pl-2 py-2 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
            A
          </div>
          <div>
            <h2 className="text-sm font-bold leading-tight">{tenantProfile?.name || "Store"}</h2>
            <p className="text-[10px] text-zinc-500">Vijayawada | Open 9AM - 9PM</p>
          </div>
        </div>
        <button className="text-sm text-green-600 font-semibold hover:text-green-700 transition-colors transition-all active:scale-95">Show All</button>
      </div>

      {/* Category filter tabs */}
      <div className="px-6 mb-8 flex gap-3 overflow-x-auto pb-2 scrollbar-hide max-w-7xl mx-auto" style={{ scrollbarWidth: 'none' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`whitespace-nowrap px-6 py-3 rounded-full font-semibold transition-all duration-300 active:scale-95 ${
              activeCategory === cat 
                ? "bg-zinc-900 text-white shadow-md" 
                : "bg-white text-zinc-600 shadow-sm hover:bg-zinc-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Responsive Grid Display */}
      <div className="px-6 mb-8 max-w-7xl mx-auto">
        <h3 className="text-lg font-bold mb-4">Menu for you</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {loading && (
            <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-7xl">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-white rounded-3xl p-4 shadow-sm border border-zinc-100 flex flex-col h-full">
                  <div className="animate-pulse bg-zinc-200/80 rounded-2xl w-full aspect-square mb-4"></div>
                  <div className="animate-pulse bg-zinc-200/80 h-5 w-3/4 rounded mb-2"></div>
                  <div className="animate-pulse bg-zinc-200/80 h-4 w-1/2 rounded mb-4"></div>
                  <div className="animate-pulse bg-zinc-200/80 h-10 w-full rounded-xl mt-auto"></div>
                </div>
              ))}
            </div>
          )}
          <AnimatePresence mode="popLayout">
            {!loading && filteredProducts.length === 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full">
                <EmptyState icon={PackageOpen} title="No products found" description="We couldn't find any products matching your search criteria. Try a different term." />
              </motion.div>
            )}
            {filteredProducts.map((product, index) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ delay: index * 0.05, type: "spring", stiffness: 300, damping: 25 }}
                key={product.id}
                className="group w-full"
              >
                <Link href={`/products/detail?id=${product.id}`} className="block h-full outline-none">
                  <div className={`bg-stone-50 rounded-[2.5rem] p-5 relative h-full min-h-[240px] flex flex-col shadow-sm cursor-pointer group-hover:shadow-lg transition-shadow overflow-hidden ${!product.is_active ? 'opacity-70' : ''}`}>
                    
                    <h4 className="text-lg font-bold leading-tight mt-2 z-10 w-[80%]">{product.name}</h4>
                    
                    <div className="mt-1 text-xs text-zinc-500 z-10">
                      <div>About 250g</div>
                      <div>₹{product.price_250g}</div>
                    </div>

                    {/* Image taking up bottom half */}
                    <div className="absolute bottom-0 right-0 left-0 h-[140px]">
                       {product.images && product.images.length > 0 && (
                         <Image 
                           src={product.images[0]} 
                           alt={product.name} 
                           fill 
                           className="object-cover mix-blend-multiply group-hover:scale-105 opacity-0 transition-all duration-500" 
                           onLoad={(e) => e.currentTarget.classList.remove('opacity-0')}
                         />
                       )}
                       {/* Subtle gradient overlay to blend image nicely */}
                       <div className="absolute inset-0 bg-gradient-to-t from-[#F5F5F4]/80 via-transparent to-transparent"></div>
                    </div>

                    {/* Badge */}
                    <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] font-bold text-orange-600 z-10">
                      {product.category}
                    </div>

                    {!product.is_active && (
                      <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] z-10 flex items-center justify-center">
                        <span className="bg-red-500 text-white font-bold px-3 py-1 rounded-lg text-sm rotate-12">OUT OF STOCK</span>
                      </div>
                    )}

                    {/* + Action Button */}
                    <motion.button 
                      whileTap={{ scale: 0.9 }}
                      disabled={!product.is_active}
                      className="absolute bottom-4 right-4 w-10 h-10 bg-[#FF5A00] disabled:bg-zinc-300 text-white rounded-2xl flex items-center justify-center z-20 shadow-lg hover:shadow-xl hover:scale-110 transition-all"
                      onClick={(e) => handleAddToCart(e, product)}
                    >
                      <Plus size={20} strokeWidth={3} />
                    </motion.button>
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Floating Bottom Navigation */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] px-8 py-4 flex items-center justify-between w-[80%] max-w-[340px] z-50">
         <Link href="/products" className={`flex flex-col items-center justify-center transition-all active:scale-95 ${pathname === '/products' ? 'text-black' : 'text-zinc-400 hover:text-zinc-600'}`}>
           <div className={`w-12 h-12 rounded-full flex items-center justify-center ${pathname === '/products' ? 'bg-black text-white' : 'bg-transparent'}`}>
             <Home size={22} strokeWidth={pathname === '/products' ? 2.5 : 2} />
           </div>
         </Link>

         <Link href="/cart" className={`relative flex flex-col items-center justify-center transition-all active:scale-95 ${pathname === '/cart' ? 'text-black' : 'text-zinc-400 hover:text-zinc-600'}`}>
           <div className={`w-12 h-12 rounded-full flex items-center justify-center ${pathname === '/cart' ? 'bg-black text-white' : 'bg-transparent'}`}>
             <ShoppingBag size={22} strokeWidth={pathname === '/cart' ? 2.5 : 2} />
           </div>
           {totalItems > 0 && (
             <motion.div 
               initial={{ scale: 0 }}
               animate={{ scale: 1 }}
               className="absolute top-0 right-0 w-5 h-5 bg-brand text-black text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm"
             >
               {totalItems}
             </motion.div>
           )}
         </Link>

         <Link href="/profile" className={`flex flex-col items-center justify-center transition-all active:scale-95 ${pathname === '/profile' ? 'text-black' : 'text-zinc-400 hover:text-zinc-600'}`}>
           <div className={`w-12 h-12 rounded-full flex items-center justify-center ${pathname === '/profile' ? 'bg-black text-white' : 'bg-transparent'}`}>
             <User size={24} strokeWidth={pathname === '/profile' ? 2.5 : 2} />
           </div>
         </Link>
      </div>

    </div>
  );
}
