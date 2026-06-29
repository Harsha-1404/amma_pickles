"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Loader2, Mail, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore, Role } from "@/lib/auth-store";
import { toast } from "sonner";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { Browser } from '@capacitor/browser';

export default function LoginView() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter both email and password.");
      return;
    }

    setIsAuthenticating(true);

    // Simulate network delay
    setTimeout(() => {
      let role: Role = "customer";
      let targetRoute = "/pickles";
      
      const sanitizedEmail = email.trim().toLowerCase();

      if (sanitizedEmail === "admin@gmail.com") {
        if (password === "admin@1") {
          role = "admin";
          targetRoute = "/admin";
        } else {
          toast.error("Invalid admin credentials.");
          setIsAuthenticating(false);
          return;
        }
      }

      // Login successful
      const userId = "USR" + Math.floor(1000 + Math.random() * 9000);
      console.log(`[LOGIN] Setting role to: ${role} for ${sanitizedEmail}`);
      login(userId, sanitizedEmail, role, { name: sanitizedEmail.split('@')[0] });
      toast.success(`Welcome back! Logged in as ${role}`);
      router.push(targetRoute);
    }, 1500);
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    
    try {
      const isNative = typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.();
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: isNative 
            ? 'com.ammapickles.app://login-callback' 
            : `${window.location.origin}/pickles`,
          skipBrowserRedirect: isNative // Prevent Supabase from redirecting the local webview
        }
      });
      
      if (error) throw error;
      
      // If native, open the URL in the system browser so Google allows it
      if (isNative && data?.url) {
        await Browser.open({ url: data.url });
      }
      
    } catch (error: any) {
      toast.error(error.message || "Failed to authenticate with Google");
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F1E8] flex flex-col items-center justify-center font-sans p-6 relative overflow-hidden">
      
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] right-[-20%] w-64 h-64 bg-[#CCFF00] rounded-full blur-[100px] opacity-40"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-64 h-64 bg-orange-400 rounded-full blur-[100px] opacity-20"></div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="w-full max-w-sm bg-white/80 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.08)] relative z-10"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-zinc-900 text-[#CCFF00] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg transform -rotate-3 hover:rotate-0 transition-transform cursor-pointer">
            <span className="text-3xl font-black">A</span>
          </div>
          <h1 className="text-2xl font-black text-zinc-900">Welcome Back</h1>
          <p className="text-sm text-zinc-500 mt-1">Sign in to Amma Pickles</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          
          {/* Email Input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Mail size={18} className="text-zinc-400" />
            </div>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:border-zinc-400 focus:bg-white transition-colors text-sm font-medium"
            />
          </div>

          {/* Password Input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Lock size={18} className="text-zinc-400" />
            </div>
            <input 
              type={showPassword ? "text" : "password"} 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password" 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-3.5 pl-11 pr-12 outline-none focus:border-zinc-400 focus:bg-white transition-colors text-sm font-medium"
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-zinc-400 hover:text-zinc-600 transition-colors focus:outline-none"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between text-xs font-semibold px-1 pt-1 pb-2">
            <label className="flex items-center gap-2 cursor-pointer text-zinc-600 group">
              <div className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors ${rememberMe ? 'bg-[#CCFF00] border-[#CCFF00] text-zinc-900' : 'border-zinc-300 group-hover:border-zinc-400'}`}>
                {rememberMe && <svg viewBox="0 0 14 14" fill="none" className="w-3 h-3"><path d="M3 7.5L5.5 10L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </div>
              <input type="checkbox" className="hidden" checked={rememberMe} onChange={() => setRememberMe(!rememberMe)} />
              Remember me
            </label>
            <button 
              type="button" 
              onClick={() => {
                if (!email) {
                  toast.error("Please enter your email address first.");
                  return;
                }
                toast.success("Password reset instructions have been sent to your email!");
              }} 
              className="text-zinc-900 hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          {/* Login Button */}
          <button 
            type="submit"
            disabled={isAuthenticating || isGoogleLoading}
            className="w-full bg-zinc-900 text-white font-bold rounded-2xl py-3.5 flex items-center justify-center hover:bg-zinc-800 active:scale-95 transition-all shadow-md disabled:opacity-80 disabled:active:scale-100"
          >
            {isAuthenticating ? <Loader2 size={20} className="animate-spin" /> : "Sign In"}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-4">
          <div className="flex-1 h-px bg-zinc-200"></div>
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">Or</span>
          <div className="flex-1 h-px bg-zinc-200"></div>
        </div>

        {/* Google Login Button */}
        <button 
          type="button"
          onClick={handleGoogleLogin}
          disabled={isAuthenticating || isGoogleLoading}
          className="mt-6 w-full bg-white border border-zinc-200 text-zinc-800 font-bold rounded-2xl py-3.5 flex items-center justify-center gap-3 hover:bg-zinc-50 active:scale-95 transition-all shadow-sm disabled:opacity-80 disabled:active:scale-100"
        >
          {isGoogleLoading ? (
            <Loader2 size={20} className="animate-spin text-zinc-500" />
          ) : (
            <>
              <svg viewBox="0 0 24 24" width="20" height="20" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </>
          )}
        </button>

        <div className="mt-8 text-center">
          <p className="text-sm text-zinc-500 font-medium">
            Are you a delivery driver?{" "}
            <Link href="/driver-login" className="text-zinc-900 font-bold hover:underline">
              Driver Login
            </Link>
          </p>
        </div>

      </motion.div>
    </div>
  );
}
