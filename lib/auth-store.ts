import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { supabase } from '@/lib/supabase';
import { useCartStore } from '@/lib/store';

export type Role = 'admin' | 'delivery' | 'customer' | null;

export interface StructuredAddress {
  houseNo: string;
  street: string;
  locality: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
}

export interface AuthState {
  user_id: string | null;
  email: string | null;
  role: Role;
  name: string | null;
  phone: string | null;
  address: StructuredAddress | string | null;
  latitude: number | null;
  longitude: number | null;
  isOnboarded: boolean;
  driverCode: string | null;
  approvalStatus: string | null;
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  login: (user_id: string, email: string, role: Role, profile?: Partial<AuthState>) => void;
  updateProfile: (profile: { name: string; phone: string; address: StructuredAddress | string; latitude: number; longitude: number }) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user_id: null,
      email: null,
      role: null,
      name: null,
      phone: null,
      address: null,
      latitude: null,
      longitude: null,
      isOnboarded: false,
      driverCode: null,
      approvalStatus: null,
      _hasHydrated: false,
      
      setHasHydrated: (state) => {
        set({ _hasHydrated: state });
      },

  login: (user_id, email, role, profile) => {
    set((state) => ({
      user_id, 
      email, 
      role, 
      name: profile?.name || null,
      phone: profile?.phone || null,
      address: profile?.address || null,
      latitude: profile?.latitude || null,
      longitude: profile?.longitude || null,
      isOnboarded: profile?.isOnboarded || false,
      driverCode: profile?.driverCode || null,
      approvalStatus: profile?.approvalStatus || null,
    }));
  },

  updateProfile: async (profile) => {
    const state = useAuthStore.getState();
    if (!state.email || !state.user_id) return;
    
    // Save to Supabase to persist across sessions/devices
    try {
      const { error } = await supabase.from('users').update({
        name: profile.name,
        phone: profile.phone,
        address: typeof profile.address === 'string' ? profile.address : JSON.stringify(profile.address),
        latitude: profile.latitude,
        longitude: profile.longitude,
        profile_completed: true
      }).eq('id', state.user_id);
      
      if (error) {
        console.error("Supabase update error:", error);
        throw error;
      }
    } catch (error) {
      console.error("Failed to save profile to database", error);
      throw error; // Rethrow to let the UI handle it
    }

    set((currentState) => {
      if (!currentState.email) return currentState;
      
      return {
        ...profile,
        isOnboarded: true,
      };
    });
  },

  logout: async () => {
    // Clear EVERYTHING to ensure strict privacy between different accounts
    set({ 
      user_id: null,
      email: null,
      role: null,
      name: null,
      phone: null,
      address: null,
      latitude: null,
      longitude: null,
      isOnboarded: false,
      driverCode: null,
      approvalStatus: null
    });
    
    // Clear cart
    useCartStore.getState().clearCart();

    // We should ALSO sign out of supabase
    await supabase.auth.signOut();
  }
    }),
    {
      name: 'auth-storage',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      }
    }
  )
);
