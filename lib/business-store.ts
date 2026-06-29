import { create } from 'zustand';
import { supabase } from './supabase';

export interface BusinessProfile {
  id: number;
  name: string;
  support_phone: string;
  address: string;
  logo_url: string | null;
  updated_at: string;
}

interface BusinessState {
  profile: BusinessProfile | null;
  isLoading: boolean;
  fetchProfile: () => Promise<void>;
  updateProfileLocal: (profile: Partial<BusinessProfile>) => void;
}

export const useBusinessStore = create<BusinessState>((set, get) => ({
  profile: null,
  isLoading: true,

  fetchProfile: async () => {
    try {
      const { data, error } = await supabase
        .from('business_profile')
        .select('*')
        .eq('id', 1)
        .single();

      if (error) {
        console.error('Error fetching business profile:', error);
        set({ isLoading: false });
        return;
      }

      set({ profile: data, isLoading: false });
    } catch (err) {
      console.error('Failed to fetch business profile:', err);
      set({ isLoading: false });
    }
  },

  updateProfileLocal: (updatedData) => {
    set((state) => ({
      profile: state.profile ? { ...state.profile, ...updatedData } : null
    }));
  }
}));
