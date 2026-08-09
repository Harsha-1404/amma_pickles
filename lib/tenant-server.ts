import { createClient } from '@supabase/supabase-js';
import type { TenantProfile } from './tenant-store';

// We must create an admin client to fetch the business config bypassing RLS, 
// or ensure RLS allows reading businesses based on `slug`.
// The RLS policy we added allows reading active businesses: `USING (is_active = true)`
// So the anon key is fine!

export async function getTenantProfile(slug: string): Promise<TenantProfile | null> {
  // Use anon key for public fetches
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      console.error('Tenant fetch error:', error?.message);
      return null;
    }

    return data as TenantProfile;
  } catch (err) {
    console.error('Unexpected error fetching tenant:', err);
    return null;
  }
}
