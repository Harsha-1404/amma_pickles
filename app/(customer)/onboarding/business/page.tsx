"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { Store, Loader2, Link2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function BusinessOnboarding() {
  const router = useRouter();
  const { user_id } = useAuthStore();
  
  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setStoreName(newName);
    if (!isSubmitting) {
      setSlug(generateSlug(newName));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !slug.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    if (!user_id) {
      toast.error("You must be logged in to create a store");
      router.push("/login?redirect=/onboarding/business");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: storeName,
          slug: slug,
          userId: user_id
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create store');
      }

      toast.success("Store created successfully!");
      // Redirect to the new store's admin dashboard using path-based routing
      router.push(`/b/${result.business.slug}/admin`);
      
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] right-[-10%] w-72 h-72 bg-brand rounded-full blur-[100px] opacity-20 pointer-events-none"></div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[2rem] p-8 shadow-xl border border-zinc-100 z-10 relative"
      >
        <div className="w-16 h-16 bg-zinc-900 text-brand rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-brand/20">
          <Store size={32} />
        </div>
        
        <h1 className="text-3xl font-black text-zinc-900 tracking-tight mb-2">Create Your Store</h1>
        <p className="text-zinc-500 font-medium text-sm mb-8">
          Launch your own high-performance delivery platform in seconds.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-zinc-900 mb-2 flex items-center gap-2">
              <Sparkles size={16} className="text-brand" /> Store Name
            </label>
            <input 
              type="text"
              value={storeName}
              onChange={handleNameChange}
              placeholder="e.g. Joe's Bakery"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-4 px-4 outline-none focus:border-zinc-900 transition-colors font-medium"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-zinc-900 mb-2 flex items-center gap-2">
              <Link2 size={16} className="text-brand" /> Store URL
            </label>
            <div className="flex items-center bg-zinc-50 border border-zinc-200 rounded-xl focus-within:border-zinc-900 transition-colors overflow-hidden">
              <span className="pl-4 pr-1 py-4 text-zinc-400 font-medium">platform.com/b/</span>
              <input 
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="store-name"
                className="w-full bg-transparent py-4 pr-4 outline-none font-bold text-zinc-900"
                required
              />
            </div>
            <p className="text-xs text-zinc-400 font-medium mt-2 ml-1">
              This is the URL your customers will visit.
            </p>
          </div>

          <button 
            type="submit"
            disabled={isSubmitting || !storeName.trim() || !slug.trim()}
            className="w-full bg-zinc-900 text-brand font-black text-lg rounded-xl py-4 flex items-center justify-center gap-2 hover:bg-zinc-800 active:scale-95 transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-xl shadow-zinc-900/10 mt-8"
          >
            {isSubmitting ? (
              <><Loader2 size={20} className="animate-spin" /> Creating Store...</>
            ) : (
              'Launch Platform'
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
