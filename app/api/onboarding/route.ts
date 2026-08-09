import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function POST(req: NextRequest) {
  try {
    const { name, slug, userId } = await req.json();

    if (!name || !slug || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Check if slug exists
    const { data: existingBusiness } = await supabaseAdmin
      .from('businesses')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existingBusiness) {
      return NextResponse.json({ error: 'Store URL is already taken. Please choose another.' }, { status: 409 });
    }

    // 2. Create the business record
    const { data: newBusiness, error: createError } = await supabaseAdmin
      .from('businesses')
      .insert({
        name,
        slug,
        theme_color: '#CCFF00', // Default Amma Pickles lime green as placeholder for new stores
        is_active: true
      })
      .select()
      .single();

    if (createError) throw createError;

    // 3. Map the user to the business as 'admin'
    const { error: mappingError } = await supabaseAdmin
      .from('tenant_users')
      .insert({
        user_id: userId,
        business_id: newBusiness.id,
        role: 'admin'
      });

    if (mappingError) throw mappingError;

    return NextResponse.json({ success: true, business: newBusiness });

  } catch (error: any) {
    console.error('Onboarding API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
