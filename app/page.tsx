"use client";
import { useTenantStore } from "@/lib/tenant-store";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";

export default function SplashScreen() {
  const tenantProfile = useTenantStore((state) => state.profile);
  const router = useRouter();
  const { role, user_id, isOnboarded, _hasHydrated } = useAuthStore();
  const [animationStage, setAnimationStage] = useState<"intro" | "logo" | "exit">("intro");

  useEffect(() => {
    // Stage 1: Intro (Wait 500ms) -> Show Logo
    const t1 = setTimeout(() => {
      setAnimationStage("logo");
    }, 500);

    // Stage 2: Logo (Wait 2000ms) -> Start Exit
    const t2 = setTimeout(() => {
      setAnimationStage("exit");
    }, 2800);

    // Stage 3: Routing (Wait 500ms after exit starts)
    const t3 = setTimeout(() => {
      // If store hasn't hydrated yet, we can't safely route. 
      // But 3.3 seconds is usually more than enough for localStorage hydration.
      // We will fallback to login if it somehow failed.
      if (!_hasHydrated) return;

      if (!role || !user_id) {
        router.push("/login");
      } else if (role === "admin") {
        router.push("/admin");
      } else if (role === "delivery") {
        router.push("/driver");
      } else {
        if (!isOnboarded) {
          router.push("/onboarding");
        } else {
          router.push("/products");
        }
      }
    }, 3500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [_hasHydrated, role, user_id, isOnboarded, router]);

  
  // Framer Motion Variants
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.2 }
    },
    exit: { 
      opacity: 0, 
      y: -50, 
      transition: { duration: 0.5, ease: "easeInOut" } 
    }
  };

  const letterVariants: Variants = {
    hidden: { y: 50, opacity: 0, rotateX: -90 },
    visible: { 
      y: 0, 
      opacity: 1, 
      rotateX: 0,
      transition: { type: "spring", stiffness: 200, damping: 20 }
    }
  };

  const appNameChars = (tenantProfile?.name || "STORE").toUpperCase().split("");

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center font-sans relative overflow-hidden">
      
      {/* Dynamic Background Accents */}
      <motion.div 
        initial={{ scale: 0, opacity: 0 }}
        animate={animationStage === "logo" ? { scale: 1, opacity: 0.3 } : { scale: 0, opacity: 0 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand rounded-full blur-[120px]"
      />
      <motion.div 
        initial={{ scale: 0, opacity: 0 }}
        animate={animationStage === "logo" ? { scale: 1, opacity: 0.2 } : { scale: 0, opacity: 0 }}
        transition={{ duration: 1.5, delay: 0.2, ease: "easeOut" }}
        className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#FF5A00] rounded-full blur-[120px]"
      />

      <AnimatePresence>
        {animationStage !== "exit" && (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate={animationStage === "logo" ? "visible" : "hidden"}
            exit="exit"
            className="relative z-10 flex flex-col items-center"
          >
            {/* The Brand Monogram */}
            <motion.div 
              initial={{ scale: 0, rotate: -180 }}
              animate={animationStage === "logo" ? { scale: 1, rotate: -3 } : { scale: 0, rotate: -180 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
              className="w-24 h-24 bg-white text-zinc-900 rounded-3xl flex items-center justify-center mb-8 shadow-[0_0_50px_color-mix(in_srgb,var(--color-brand)_40%,transparent)]"
            >
              <img src="/logo.png" alt="Logo" className="w-16 h-16 object-contain" />
            </motion.div>

            {/* The Brand Name (Letter by Letter) */}
            <div className="flex space-x-1 perspective-1000">
              {appNameChars.map((char, index) => (
                <motion.span
                  key={index}
                  variants={letterVariants}
                  className={`text-3xl md:text-5xl font-black ${char === " " ? "w-3" : ""} text-white tracking-tight`}
                >
                  {char}
                </motion.span>
              ))}
            </div>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={animationStage === "logo" ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.8, delay: 1.2 }}
              className="mt-6 text-zinc-400 font-bold uppercase tracking-[0.3em] text-xs"
            >
              Fresh & Delicious
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
