import { create } from 'zustand';
import { supabase } from './supabase';

export interface TenantProfile {
  id: string;
  slug: string;
  name: string;
  theme_color: string;
  font_family: string;
  logo_url: string | null;
  banner_url: string | null;
  favicon_url: string | null;
  currency_code: string;
  currency_symbol: string;
  delivery_fee: number;
  free_delivery_threshold: number;
  delivery_radius_km: number;
  tax_rate: number;
  support_phone: string;
  support_email: string;
  address: string;
  social_media_links: any;
  working_hours: any;
  payment_methods_enabled: any;
  is_active: boolean;
  created_at: string;
}

interface TenantState {
  profile: TenantProfile | null;
  isLoading: boolean;
  setTenantProfile: (profile: TenantProfile) => void;
  updateProfileLocal: (profile: Partial<TenantProfile>) => void;
}

export const useTenantStore = create<TenantState>((set) => ({
  profile: null,
  isLoading: true, // starts loading until server hydration

  setTenantProfile: (profile) => {
    set({ profile, isLoading: false });
  },

  updateProfileLocal: (updatedData) => {
    set((state) => ({
      profile: state.profile ? { ...state.profile, ...updatedData } : null
    }));
  }
}));
