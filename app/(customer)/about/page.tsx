"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { motion } from "framer-motion";
import { Info, Heart, Award, Leaf } from "lucide-react";

export default function AboutPage() {
  const tenantProfile = useTenantStore((state) => state.profile);
  return (
    <div className="min-h-screen bg-[#F2F1E8] font-sans pb-32">
      <div className="px-6 pt-8 max-w-2xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="w-20 h-20 bg-zinc-900 text-brand rounded-[2rem] flex items-center justify-center font-black text-4xl mx-auto mb-6 shadow-xl rotate-3">
            A
          </div>
          <h1 className="text-4xl font-black text-zinc-900 tracking-tight mb-4">{tenantProfile?.name || "Store"}</h1>
          <p className="text-zinc-600 font-medium text-lg leading-relaxed">
            Crafting authentic, mouth-watering food using generation-old recipes.
          </p>
        </motion.div>

        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-[2rem] p-8 shadow-sm border border-zinc-100"
          >
            <div className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mb-4">
              <Heart size={24} />
            </div>
            <h2 className="text-xl font-black text-zinc-900 mb-2">Our Story</h2>
            <p className="text-zinc-600 font-medium leading-relaxed">
              What started as a small kitchen experiment has now grown into a beloved brand. We believe in preserving the traditional art of cooking, ensuring every order is packed with love and flavor.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-zinc-900 text-white rounded-[2rem] p-8 shadow-xl"
            >
              <div className="w-12 h-12 bg-zinc-800 text-brand rounded-2xl flex items-center justify-center mb-4">
                <Leaf size={24} />
              </div>
              <h2 className="text-xl font-black mb-2">100% Organic</h2>
              <p className="text-zinc-400 font-medium leading-relaxed text-sm">
                We source only the freshest, chemical-free ingredients directly from local farmers to ensure pure, unadulterated taste.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-orange-50 text-orange-900 rounded-[2rem] p-8 shadow-sm border border-orange-100"
            >
              <div className="w-12 h-12 bg-white text-orange-500 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
                <Award size={24} />
              </div>
              <h2 className="text-xl font-black mb-2">Premium Quality</h2>
              <p className="text-orange-700/80 font-medium leading-relaxed text-sm">
                No artificial preservatives. No synthetic colors. Just naturally fermented, sun-dried goodness in every bite.
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
