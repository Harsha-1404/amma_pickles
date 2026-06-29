import { supabase } from './supabase';

export type Promotion = {
  id: string;
  code: string;
  campaign_id: string | null;
  priority: number;
  discount_amount: number;
  discount_type: 'amount' | 'percentage' | 'free_delivery' | 'bogo';
  min_order: number;
  max_discount: number;
  usage_limit: number | null;
  used_count: number;
  per_customer_limit: number;
  start_date: string | null;
  expiry_date: string | null;
  status: 'Active' | 'Draft' | 'Paused' | 'Disabled';
  is_archived: boolean;
  is_hidden: boolean;
  restore_on_cancel: boolean;
  time_config: any;
  location_config: any;
  payment_config: any;
  segment_config: string;
  bogo_config: any;
  scope: 'entire_cart' | 'specific_products' | 'specific_categories' | 'first_order';
  applicable_product_ids: string[];
  applicable_categories: string[];
  assigned_customer_ids: string[];
  is_first_order_only: boolean;
  created_at: string;
};

export type EvaluatedPromotion = Promotion & {
  calculated_discount: number;
  rejection_reason?: string;
  is_eligible: boolean;
};

export async function evaluatePromotions(
  cartTotal: number,
  items: { productId: string; price: number; quantity: number; category?: string }[],
  customerId?: string,
  deliveryLocation?: string,
  paymentMethod?: string,
  specificCode?: string
): Promise<EvaluatedPromotion[]> {
  
  // Check global feature flag for promotions
  const { data: flag } = await supabase.from('feature_flags').select('is_enabled').eq('feature_name', 'enable_promotions').single();
  if (flag && !flag.is_enabled) {
    return [];
  }

  // Fetch all active, unarchived promotions
  let query = supabase
    .from('promotions')
    .select('*')
    .eq('is_archived', false)
    .eq('status', 'Active');

  if (specificCode) {
    query = query.eq('code', specificCode.toUpperCase());
  } else {
    // Only fetch non-hidden ones if specificCode is not provided
    query = query.eq('is_hidden', false);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  const promotions = data as Promotion[];
  const evaluated: EvaluatedPromotion[] = [];
  const now = new Date();
  
  // Map categories if missing in items
  const productIds = items.map(i => i.productId);
  const { data: productsData } = await supabase.from('products').select('id, category').in('id', productIds);
  const catMap = new Map((productsData || []).map(p => [p.id, p.category]));
  items.forEach(item => {
    if (!item.category) item.category = catMap.get(item.productId);
  });

  // Get user segment and order count if customer is present
  let userSegment = 'all';
  let orderCount = 0;
  if (customerId) {
    const { data: userData } = await supabase.from('users').select('segment').eq('id', customerId).single();
    if (userData) userSegment = userData.segment || 'all';
    
    const { count } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('customer_id', customerId);
    orderCount = count || 0;
  }

  for (const promo of promotions) {
    let is_eligible = true;
    let rejection_reason = '';

    // 1. Check Dates
    if (promo.start_date && new Date(promo.start_date) > now) {
      is_eligible = false; rejection_reason = 'Promotion has not started yet';
    } else if (promo.expiry_date && new Date(promo.expiry_date) < now) {
      is_eligible = false; rejection_reason = 'Promotion has expired';
    }

    // 2. Check Usage Limits
    if (is_eligible && promo.usage_limit && promo.used_count >= promo.usage_limit) {
      is_eligible = false; rejection_reason = 'Promotion limit reached';
    }

    // 3. Check Per Customer Limit
    if (is_eligible && customerId) {
      const { count: customerUsage } = await supabase
        .from('promotion_reservations')
        .select('*', { count: 'exact', head: true })
        .eq('promotion_id', promo.id)
        .eq('customer_id', customerId)
        .in('status', ['Reserved', 'Used']);
      
      if ((customerUsage || 0) >= promo.per_customer_limit) {
        is_eligible = false; rejection_reason = 'You have reached your limit for this promotion';
      }
    }

    // 4. Assigned Customers
    if (is_eligible && promo.assigned_customer_ids?.length > 0) {
      if (!customerId || !promo.assigned_customer_ids.includes(customerId)) {
        is_eligible = false; rejection_reason = 'Reserved for specific customers';
      }
    }

    // 5. Customer Segments
    if (is_eligible && promo.segment_config && promo.segment_config !== 'all') {
      if (promo.segment_config !== userSegment) {
        is_eligible = false; rejection_reason = `Available for ${promo.segment_config}s only`;
      }
    }

    // 6. First Order Only
    if (is_eligible && promo.is_first_order_only) {
      if (!customerId) {
        is_eligible = false; rejection_reason = 'Please login to claim first order offer';
      } else if (orderCount > 0) {
        is_eligible = false; rejection_reason = 'Valid for first-time orders only';
      }
    }

    // 7. Payment Config
    if (is_eligible && promo.payment_config?.methods?.length > 0) {
      if (!paymentMethod || !promo.payment_config.methods.includes(paymentMethod)) {
        is_eligible = false; rejection_reason = `Requires payment via ${promo.payment_config.methods.join(', ')}`;
      }
    }

    // 8. Location Config
    if (is_eligible && promo.location_config?.cities?.length > 0) {
      if (!deliveryLocation || !promo.location_config.cities.some((c: string) => deliveryLocation.toLowerCase().includes(c.toLowerCase()))) {
        is_eligible = false; rejection_reason = `Not applicable for your location`;
      }
    }

    // 9. Time Config (e.g. Happy Hour)
    if (is_eligible && promo.time_config?.days?.length > 0) {
      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const currentDay = daysOfWeek[now.getDay()];
      if (!promo.time_config.days.includes(currentDay)) {
        is_eligible = false; rejection_reason = `Only valid on ${promo.time_config.days.join(', ')}`;
      } else {
        const currentHour = now.getHours();
        if (promo.time_config.start_hour !== undefined && currentHour < promo.time_config.start_hour) {
           is_eligible = false; rejection_reason = `Available from ${promo.time_config.start_hour}:00`;
        }
        if (promo.time_config.end_hour !== undefined && currentHour >= promo.time_config.end_hour) {
           is_eligible = false; rejection_reason = `Ended at ${promo.time_config.end_hour}:00`;
        }
      }
    }

    // 10. Minimum Order
    if (is_eligible && cartTotal < promo.min_order) {
      is_eligible = false; rejection_reason = `Minimum order amount is ₹${promo.min_order}`;
    }

    // Calculate Eligible Subtotal for Discount
    let eligibleSubtotal = 0;
    if (promo.scope === 'entire_cart' || promo.scope === 'first_order') {
      eligibleSubtotal = cartTotal;
    } else if (promo.scope === 'specific_products') {
      const applicableIds = promo.applicable_product_ids || [];
      items.forEach(item => {
        if (applicableIds.includes(item.productId)) {
          eligibleSubtotal += (item.price * item.quantity);
        }
      });
    } else if (promo.scope === 'specific_categories') {
      const applicableCats = promo.applicable_categories || [];
      items.forEach(item => {
        if (item.category && applicableCats.includes(item.category)) {
          eligibleSubtotal += (item.price * item.quantity);
        }
      });
    }

    if (is_eligible && eligibleSubtotal <= 0 && promo.discount_type !== 'free_delivery' && promo.discount_type !== 'bogo') {
      is_eligible = false; rejection_reason = 'Does not apply to any items in your cart';
    }

    // Calculate final discount amount
    let calculated_discount = 0;
    if (is_eligible) {
      if (promo.discount_type === 'free_delivery') {
        calculated_discount = 40; // Delivery fee
      } else if (promo.discount_type === 'percentage') {
        calculated_discount = Math.floor(eligibleSubtotal * (promo.discount_amount / 100));
        if (promo.max_discount > 0 && calculated_discount > promo.max_discount) {
          calculated_discount = promo.max_discount;
        }
      } else if (promo.discount_type === 'bogo') {
         if (promo.bogo_config?.buy_id && promo.bogo_config?.get_id) {
           const buyItem = items.find(i => i.productId === promo.bogo_config.buy_id);
           const getItem = items.find(i => i.productId === promo.bogo_config.get_id);
           
           if (!buyItem || buyItem.quantity < promo.bogo_config.buy_qty) {
              is_eligible = false; rejection_reason = `Buy ${promo.bogo_config.buy_qty} required products to unlock this offer`;
           } else if (!getItem) {
              is_eligible = false; rejection_reason = `Please add the free item to your cart`;
           } else {
              // Valid BOGO
              const eligibleFreeItems = Math.floor(buyItem.quantity / promo.bogo_config.buy_qty) * promo.bogo_config.get_qty;
              const freeItemsToDiscount = Math.min(eligibleFreeItems, getItem.quantity);
              
              const discountPercent = promo.bogo_config.discount || 100;
              calculated_discount = Math.floor(freeItemsToDiscount * getItem.price * (discountPercent / 100));
           }
         }
      } else {
        // Amount discount
        calculated_discount = promo.discount_amount;
        if (calculated_discount > eligibleSubtotal) {
          calculated_discount = eligibleSubtotal;
        }
      }
    }

    evaluated.push({
      ...promo,
      calculated_discount: is_eligible ? calculated_discount : 0,
      rejection_reason,
      is_eligible
    });
  }

  // Sort: Eligible first, then Priority DESC, then Discount Amount DESC
  return evaluated.sort((a, b) => {
    if (a.is_eligible && !b.is_eligible) return -1;
    if (!a.is_eligible && b.is_eligible) return 1;
    if (a.priority !== b.priority) return b.priority - a.priority;
    return b.calculated_discount - a.calculated_discount;
  });
}
