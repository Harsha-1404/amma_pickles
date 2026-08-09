"use client";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Trash2, Plus, Minus, Home, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { useCartStore } from "@/lib/store";

export default function CartView() {
  const router = useRouter();
  const pathname = usePathname();
  
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  
  const totalPrice = items.reduce((total, item) => total + (item.price * item.quantity), 0);
  const totalItems = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex flex-col font-sans pb-32 relative">
      {/* Top Navigation */}
      <header className="px-6 pt-12 pb-4 flex items-center gap-4 bg-[#F2F1E8] sticky top-0 z-20">
        <button 
          onClick={() => router.back()}
          className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
        >
          <ChevronLeft size={24} className="text-zinc-800" />
        </button>
        <h1 className="text-2xl font-black text-zinc-900">Your Cart</h1>
      </header>

      <div className="px-6 mt-4 flex-1">
        {items.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-[60vh] text-center px-4"
          >
            <div className="relative w-48 h-48 mb-6">
              <motion.div 
                animate={{ scale: [1, 1.05, 1], rotate: [0, 2, -2, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 bg-brand rounded-[40%] blur-[30px] opacity-20"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <ShoppingBag size={80} className="text-zinc-200 stroke-1" />
              </div>
            </div>
            <h2 className="text-2xl font-black text-zinc-900 tracking-tight">Your cart is empty</h2>
            <p className="text-zinc-500 mt-2 mb-8 max-w-[250px]">
              Looks like you haven't added any items to your cart yet.
            </p>
            <Link href="/products" className="bg-zinc-900 text-brand px-8 py-4 rounded-full font-black shadow-xl hover:scale-105 active:scale-95 transition-all">
              Explore Menu
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {items.map((item) => (
                <motion.div 
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, height: 0, marginBottom: 0 }}
                  className="bg-white rounded-3xl p-4 flex gap-4 shadow-sm"
                >
                  {/* Image */}
                  <div className="w-24 h-24 bg-stone-50 rounded-2xl relative overflow-hidden flex-shrink-0">
                    {item.image ? (
                      <Image 
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover mix-blend-multiply"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">🫙</div>
                    )}
                  </div>
                  
                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-zinc-900 leading-tight">{item.name}</h3>
                        <p className="text-xs text-zinc-500 mt-1">{item.weight}</p>
                      </div>
                      <button 
                        onClick={() => removeItem(item.id)}
                        className="text-red-400 hover:text-red-600 transition-colors p-1"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="flex justify-between items-center mt-2">
                      <div className="font-black text-lg">₹{item.price * item.quantity}</div>
                      
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-3 bg-zinc-100 px-2 py-1.5 rounded-full">
                        <button 
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-zinc-600 shadow-sm active:scale-90 transition-transform"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-zinc-600 shadow-sm active:scale-90 transition-transform"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Receipt Summary */}
            <div className="bg-white rounded-3xl p-6 mt-8 shadow-sm">
              <h3 className="font-bold mb-4">Order Summary</h3>
              <div className="space-y-2 text-sm text-zinc-600 mb-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-zinc-900">₹{totalPrice}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span className="font-bold text-green-600">Free</span>
                </div>
              </div>
              <div className="w-full h-px bg-zinc-200 mb-4"></div>
              <div className="flex justify-between text-lg">
                <span className="font-black text-zinc-900">Total</span>
                <span className="font-black text-zinc-900">₹{totalPrice}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Checkout Footer (only if items exist) */}
      <AnimatePresence>
        {items.length > 0 && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 w-full max-w-[420px] px-6 z-40 pointer-events-none"
          >
            <Link href="/checkout" className="block pointer-events-auto">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                className="w-full bg-brand text-black font-black text-lg rounded-full py-5 text-center shadow-[0_10px_30px_rgba(204,255,0,0.4)] transition-shadow hover:shadow-[0_10px_40px_color-mix(in_srgb,var(--color-brand)_60%,transparent)]"
              >
                Proceed to Checkout
              </motion.button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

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
