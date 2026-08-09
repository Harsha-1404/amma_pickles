"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export default function ContactPage() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopy = (text: string, type: 'phone' | 'email') => {
    navigator.clipboard.writeText(text);
    toast.success(`${type === 'phone' ? 'Phone number' : 'Email address'} copied to clipboard!`);
    
    if (type === 'phone') {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    } else {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F1E8] font-sans pb-32">
      <div className="px-6 pt-8 max-w-2xl mx-auto">
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-black text-zinc-900 tracking-tight mb-4">Get in Touch</h1>
          <p className="text-zinc-600 font-medium text-lg leading-relaxed">
            Have a question about our food or a bulk order request? We'd love to hear from you.
          </p>
        </motion.div>

        <div className="space-y-6">
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-brand/20 text-[#99cc00] rounded-full flex items-center justify-center mb-4">
                <Phone size={20} />
              </div>
              <h3 className="font-bold text-zinc-900 mb-1">Call Us</h3>
              <p className="text-zinc-500 text-sm font-medium mb-3">Mon-Sat, 9AM to 6PM</p>
              <div className="flex items-center gap-2 mt-1">
                <a href="tel:+919876543210" className="font-black text-lg text-zinc-900 hover:text-[#99cc00] transition-colors">
                  +91 98765 43210
                </a>
                <button 
                  onClick={() => handleCopy('+91 98765 43210', 'phone')}
                  className="w-8 h-8 flex items-center justify-center bg-zinc-50 hover:bg-zinc-100 text-zinc-400 rounded-full transition-colors active:scale-95"
                >
                  {copiedPhone ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-zinc-100 flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-4">
                <Mail size={20} />
              </div>
              <h3 className="font-bold text-zinc-900 mb-1">Email Us</h3>
              <p className="text-zinc-500 text-sm font-medium mb-3">We'll reply within 24hrs</p>
              <div className="flex items-center gap-2 mt-1">
                <a href={`mailto:support@${tenantProfile?.slug || "store"}.com`} className="font-black text-lg text-zinc-900 hover:text-blue-500 transition-colors break-all">
                  hello@{tenantProfile?.slug || "store"}.com
                </a>
                <button 
                  onClick={() => handleCopy(`hello@${tenantProfile?.slug || "store"}.com`, 'email')}
                  className="w-8 h-8 flex items-center justify-center bg-zinc-50 hover:bg-zinc-100 text-zinc-400 rounded-full transition-colors active:scale-95 shrink-0"
                >
                  {copiedEmail ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-zinc-900 rounded-[2rem] p-8 shadow-xl text-white"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-zinc-800 text-brand rounded-2xl flex items-center justify-center">
                <MapPin size={24} />
              </div>
              <div>
                <h2 className="text-xl font-black">Our Kitchen</h2>
                <p className="text-zinc-400 font-medium text-sm">Where the magic happens</p>
              </div>
            </div>
            <p className="text-zinc-300 font-medium leading-relaxed">
              123 Spice Market Road<br />
              Autonagar, Vijayawada<br />
              Andhra Pradesh, India 520007
            </p>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
