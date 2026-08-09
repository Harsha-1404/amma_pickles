"use client";
import { useState, use, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { ChevronLeft, Bookmark, RotateCw, Plus, Minus, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useCartStore } from "@/lib/store";
import { useLiveProducts } from "@/hooks/useRealtime";

// Image Stack Component
const ImageStack = ({ images, productName }: { images: string[], productName: string }) => {
  const [deck, setDeck] = useState<string[]>(images);

  useEffect(() => {
    if (images && images.length > 0) {
      setDeck(images);
    }
  }, [images]);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 80;
    if (info.offset.x > threshold) {
      // Swipe Right (Previous Image)
      setDeck((prev) => {
        const newArray = [...prev];
        const lastItem = newArray.pop();
        if (lastItem) newArray.unshift(lastItem);
        return newArray;
      });
    } else if (info.offset.x < -threshold) {
      // Swipe Left (Next Image)
      setDeck((prev) => {
        const newArray = [...prev];
        const firstItem = newArray.shift();
        if (firstItem) newArray.push(firstItem);
        return newArray;
      });
    }
  };

  if (!deck || deck.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-zinc-400">No Image Available</div>;
  }

  return (
    <div className="relative w-full aspect-square flex justify-center items-center">
      <AnimatePresence>
        {deck.map((imgUrl, index) => {
          if (index > 2) return null; // Show only top 3

          const isFront = index === 0;

          return (
            <motion.div
              key={imgUrl + index} // key needs to be somewhat unique but stable for framer
              className="absolute w-full h-full rounded-[3rem] shadow-2xl bg-white overflow-hidden"
              style={{
                x: isFront ? x : 0,
                rotate: isFront ? rotate : 0,
                opacity: isFront ? opacity : 1,
                zIndex: deck.length - index,
              }}
              drag={isFront && deck.length > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={isFront && deck.length > 1 ? handleDragEnd : undefined}
              initial={{ scale: 0.8, y: 50, opacity: 0 }}
              animate={{ 
                scale: 1 - index * 0.05, 
                y: index * 20, 
                opacity: index === 0 ? 1 : index === 1 ? 0.85 : 0.70 
              }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            >
              <Image 
                src={imgUrl}
                alt={`${productName} image`}
                fill
                className="object-cover pointer-events-none opacity-0 transition-opacity duration-500"
                priority={index === 0}
                onLoad={(e) => e.currentTarget.classList.remove('opacity-0')}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
      {images.length > 1 && (
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 flex gap-1">
          {images.map((imgUrl, i) => (
            <div key={i} className={`w-1.5 h-1.5 rounded-full ${imgUrl === deck[0] ? 'bg-zinc-800' : 'bg-zinc-300'}`} />
          ))}
        </div>
      )}
    </div>
  );
};

import { Suspense } from "react";

function ProductContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  
  const { products, loading } = useLiveProducts();
  
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-orange-500 w-10 h-10" /></div>;
  }

  const rawProduct = products.find((p: any) => p.id === id);
  
  if (!rawProduct) {
    return <div className="min-h-screen flex items-center justify-center font-bold text-zinc-500">Product not found</div>;
  }

  return <ProductDetails rawProduct={rawProduct} />;
}

function ProductDetails({ rawProduct }: { rawProduct: any }) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);

  // Map AdminProduct to local format with fallback pricing for missing weights
  const p250 = Number(rawProduct.price_250g) || 0;
  const p500 = Number(rawProduct.price_500g) > 0 ? Number(rawProduct.price_500g) : Math.round(p250 * 1.9);
  const p1kg = Number(rawProduct.price_1kg) > 0 ? Number(rawProduct.price_1kg) : Math.round(p250 * 3.6);

  const pickle = {
    id: rawProduct.id,
    name: rawProduct.name,
    category: rawProduct.category,
    basePrice: p250,
    images: rawProduct.images || [],
    badges: ["Authentic Andhra Spice", "No Preservatives"],
    description: rawProduct.description,
    variants: [
      { weight: "250g", priceMultiplier: 1, exactPrice: p250 },
      { weight: "500g", priceMultiplier: p250 > 0 ? p500 / p250 : 1.9, exactPrice: p500 },
      { weight: "1kg", priceMultiplier: p250 > 0 ? p1kg / p250 : 3.6, exactPrice: p1kg },
    ]
  };
  
  const [selectedVariant, setSelectedVariant] = useState(pickle.variants[0]);
  const [quantity, setQuantity] = useState(1);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const currentPrice = (selectedVariant.exactPrice * quantity).toFixed(0);

  const handleCheckout = () => {
    setIsCheckingOut(true);
    // Add current selection to cart
    addItem({
      productId: pickle.id,
      name: pickle.name,
      image: pickle.images[0] || "",
      weight: selectedVariant.weight,
      price: selectedVariant.exactPrice,
      quantity: quantity,
    });
    
    // Simulate slight delay for premium feel before routing to checkout
    setTimeout(() => {
      router.push(`/checkout`);
    }, 400);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="min-h-screen bg-[#F2F1E8] flex flex-col font-sans overflow-x-hidden"
    >
      {/* Top Navigation */}
      <header className="px-6 pt-12 pb-4 flex justify-between items-center absolute top-0 w-full z-20">
        <button 
          onClick={() => router.back()}
          className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
        >
          <ChevronLeft size={24} className="text-zinc-800" />
        </button>
        <div className="flex gap-4">
          <button className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm active:scale-95 transition-transform">
            <Bookmark size={20} className="text-zinc-600" />
          </button>
        </div>
      </header>

      {/* Massive Hero Section */}
      <div className="relative pt-32 pb-20 px-6 flex-1 flex flex-col items-center z-10 w-full max-w-lg mx-auto">
        <div className="w-full text-center mb-8">
          <h1 className="text-4xl font-black text-zinc-900 leading-tight mb-2">
            {pickle.name}
          </h1>
          <div className="text-sm font-bold text-zinc-500 uppercase tracking-widest">{pickle.category}</div>
        </div>

        {/* The Image Stack Deck */}
        <div className="w-full max-w-sm px-4">
           <ImageStack images={pickle.images} productName={pickle.name} />
        </div>
      </div>

      {/* Asymmetrical Dark Bottom Drawer */}
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-zinc-900 rounded-t-[3rem] text-white px-6 pt-8 pb-32 relative z-20 flex-1 w-full"
      >
        <div className="w-12 h-1 bg-zinc-700 rounded-full mx-auto mb-8"></div>

        <p className="text-zinc-400 text-sm leading-relaxed mb-8">
          {pickle.description}
        </p>

        <h3 className="text-xl font-bold mb-6">Customize Your Jar</h3>

        {/* Variant Selectors */}
        <div className="mb-8">
          <label className="text-sm text-zinc-400 mb-3 block">Select Weight</label>
          <div className="flex gap-3">
            {pickle.variants.map((variant) => (
              <button
                key={variant.weight}
                onClick={() => setSelectedVariant(variant)}
                className={`flex-1 py-3 rounded-2xl font-bold transition-all active:scale-95 ${
                  selectedVariant.weight === variant.weight
                    ? "bg-brand text-black shadow-[0_0_15px_color-mix(in_srgb,var(--color-brand)_30%,transparent)]"
                    : "bg-zinc-800 text-white border border-zinc-700 hover:bg-zinc-700"
                }`}
              >
                {variant.weight}
              </button>
            ))}
          </div>
        </div>

        {/* Quantity Selector */}
        <div className="mb-8 flex justify-between items-center bg-zinc-800 p-4 rounded-3xl border border-zinc-700">
          <div className="flex items-center gap-3">
            <span className="font-bold">Quantity</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center text-white active:scale-90 transition-transform hover:bg-zinc-600"
            >
              <Minus size={18} />
            </button>
            <span className="font-bold text-lg w-4 text-center">{quantity}</span>
            <button 
              onClick={() => setQuantity(quantity + 1)}
              className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center text-white active:scale-90 transition-transform hover:bg-zinc-600"
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

      </motion.div>

      {/* Floating Checkout Footer */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] p-6 z-50 bg-gradient-to-t from-zinc-900 via-zinc-900/90 to-transparent pointer-events-none">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleCheckout}
          disabled={isCheckingOut || !rawProduct.is_active}
          className="w-full bg-brand disabled:bg-zinc-600 disabled:text-zinc-400 text-black font-black text-lg rounded-full py-5 text-center flex justify-between items-center px-8 shadow-2xl pointer-events-auto disabled:opacity-70 transition-all hover:shadow-[0_10px_40px_color-mix(in_srgb,var(--color-brand)_60%,transparent)]"
        >
          {isCheckingOut ? (
             <span className="flex items-center gap-2">
               <Loader2 className="animate-spin" size={20} /> Adding to Cart...
             </span>
          ) : (
             <span>{!rawProduct.is_active ? 'Out of Stock' : 'Checkout Now'}</span>
          )}
          <div className="flex items-center gap-2">
            <span>₹{currentPrice}</span>
            <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center text-white ml-2">
              <ChevronLeft size={20} className="rotate-180" />
            </div>
          </div>
        </motion.button>
      </div>

    </motion.div>
  );
}

export default function ProductView() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold text-zinc-500">Loading...</div>}>
      <ProductContent />
    </Suspense>
  );
}
