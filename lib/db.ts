import { supabase } from './supabase';
import { useTenantStore } from './tenant-store';

function getTenantId(providedId?: string) {
  if (providedId) return providedId;
  const storeId = useTenantStore.getState().profile?.id;
  if (!storeId) {
    throw new Error("Business ID is required for multi-tenant operations.");
  }
  return storeId;
}


export type Product = {
  id: string;
  name: string;
  category: string;
  price_250g: number;
  price_500g: number;
  price_1kg: number;
  stock: number;
  images: string[];
  description: string;
  is_active: boolean;
  created_at: string;
};

export type Order = {
  id: string;
  customer_id: string;
  status: string;
  total_amount: number;
  delivery_fee: number;
  discount_amount: number;
  coupon_code: string | null;
  payment_method: string;
  payment_status: string;
  transaction_id: string | null;
  delivery_address: any;
  latitude: number | null;
  longitude: number | null;
  driver_id: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  weight: string;
  quantity: number;
  price: number;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  is_read: boolean;
  created_at: string;
};

import { Promotion, evaluatePromotions } from './promotions';
export type { Promotion } from './promotions';

// --- Products ---

export async function fetchProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*').eq('business_id', getTenantId())
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data as Product[];
}

export async function createProduct(productData: Partial<Product>) {
  const { data, error } = await supabase
    .from('products')
    .insert({ ...productData, business_id: getTenantId() })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(productId: string, updates: Partial<Product>) {
  const { data, error } = await supabase
    .from('products')
    .update(updates).eq('business_id', getTenantId())
    .eq('id', productId)
    .select();

  if (error) throw error;
  if (!data || data.length === 0) throw new Error("Update failed. Product not found or permission denied.");
}

export async function deleteProduct(productId: string) {
  const { data, error } = await supabase
    .from('products')
    .delete().eq('business_id', getTenantId())
    .eq('id', productId)
    .select();

  if (error) throw error;
  if (!data || data.length === 0) throw new Error("Delete failed. Product not found or permission denied.");
}

// --- Orders ---

export async function fetchCustomerOrders(userId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)').eq('business_id', getTenantId())
    .eq('customer_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function fetchAllOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), customer:users!orders_customer_id_fkey(name, phone)').eq('business_id', getTenantId())
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function fetchOrderItems(orderId: string) {
  const { data, error } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data as OrderItem[];
}

export async function fetchAllOrderItems() {
  const { data, error } = await supabase
    .from('order_items')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as OrderItem[];
}

export async function createOrder(
  orderData: Partial<Order>, 
  items: { productId: string; product_name: string; price: number; quantity: number; weight: string }[],
  promoCode?: string
) {
  // Generate a predictable order ID so we can reserve the promotion before inserting
  const orderId = crypto.randomUUID();

  // 1. Recalculate Subtotal from DB to prevent client spoofing
  const productIds = items.map(i => i.productId);
  const { data: dbProducts } = await supabase.from('products').select('id, price_250g, price_500g, price_1kg, category').eq('business_id', getTenantId()).in('id', productIds);
  const productMap = new Map((dbProducts || []).map(p => [p.id, p]));

  let rawSubtotal = 0;
  const secureItems = items.map(item => {
    const dbProduct = productMap.get(item.productId);
    if (!dbProduct) throw new Error(`Product not found: ${item.product_name}`);
    
    // Determine expected price based on weight
    const p250 = Number(dbProduct.price_250g) || 0;
    let expectedPrice = p250;
    if (item.weight === '500g') {
      expectedPrice = Number(dbProduct.price_500g) > 0 ? Number(dbProduct.price_500g) : Math.round(p250 * 1.9);
    }
    if (item.weight === '1kg') {
      expectedPrice = Number(dbProduct.price_1kg) > 0 ? Number(dbProduct.price_1kg) : Math.round(p250 * 3.6);
    }

    if (item.price !== expectedPrice) {
       console.warn(`Price mismatch for ${item.product_name}. Using DB price.`);
    }

    rawSubtotal += (expectedPrice * item.quantity);
    return {
       ...item,
       price: expectedPrice,
       order_id: orderId,
       category: dbProduct.category
    };
  });

  let deliveryFee = 40;
  let finalDiscount = 0;
  let appliedPromoId = null;

  // 2. Evaluate Promotion Securely
  if (promoCode && orderData.customer_id) {
     const evaluated = await evaluatePromotions(
        rawSubtotal, 
        secureItems, 
        orderData.customer_id, 
        orderData.delivery_address?.city || '',
        orderData.payment_method,
        promoCode
     );

     const validPromo = evaluated.find(p => p.is_eligible);
     if (validPromo) {
        // 3. Attempt to atomically reserve the promotion
        const { data: reserved, error: rpcError } = await supabase.rpc('reserve_promotion', {
           p_promo_id: validPromo.id,
           p_customer_id: orderData.customer_id,
           p_order_id: orderId
        });

        if (reserved) {
           finalDiscount = validPromo.calculated_discount;
           appliedPromoId = validPromo.id;
           if (validPromo.discount_type === 'free_delivery') {
              deliveryFee = 0;
           }
        } else {
           throw new Error('Promotion reservation failed (limit reached or concurrent usage)');
        }
     } else {
        throw new Error('Invalid or ineligible promotion code');
     }
  }

  const finalTotal = rawSubtotal + deliveryFee - (appliedPromoId && deliveryFee === 0 ? 0 : finalDiscount); // Note: free_delivery discounts delivery fee directly

  // 4. Insert Order
  const insertPayload = {
       ...orderData,
       id: orderId,
       business_id: getTenantId(),
       total_amount: finalTotal,
       delivery_fee: deliveryFee,
       discount_amount: finalDiscount,
       promotion_id: appliedPromoId,
       coupon_code: promoCode,
       // Ensure delivery_address is serialized as a JSON string for the DB
       delivery_address: typeof orderData.delivery_address === 'object' 
         ? JSON.stringify(orderData.delivery_address) 
         : orderData.delivery_address,
  };

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert(insertPayload)
    .select()
    .single();

  if (orderError) {
    console.error("Supabase order insert error:", JSON.stringify(orderError));
    throw new Error(orderError.message || "Failed to create order in database");
  }

  // 5. Insert items (map to snake_case column names)
  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(secureItems.map(i => ({
       order_id: i.order_id,
       product_id: i.productId,
       product_name: i.product_name,
       weight: i.weight,
       quantity: i.quantity,
       price: i.price
    })));

  if (itemsError) throw itemsError;

  // 6. Record Initial Event
  const { error: eventError } = await supabase
    .from('order_events')
    .insert({
      order_id: orderId,
      business_id: getTenantId(),
      event_type: 'Order Placed',
      description: 'Customer checked out successfully.'
    });
  if (eventError) console.error("Event error:", eventError);

  // Note: if order items fail, the reservation will expire in 10 minutes, but we ideally should rollback.
  return order;
}

export async function fetchOrderEvents(orderId: string) {
  const { data, error } = await supabase
    .from('order_events')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function updateOrderStatus(orderId: string, status: string, driverId?: string, reason?: string) {
  const updateData: any = { status, updated_at: new Date().toISOString() };
  if (driverId !== undefined) {
    updateData.driver_id = driverId;
  }

  const { error } = await supabase
    .from('orders')
    .update(updateData).eq('business_id', getTenantId())
    .eq('id', orderId);

  if (error) throw error;

  // Insert corresponding event
  let eventType = status;
  let description = `Order status updated to ${status}.`;

  if (status === 'Assigned' && driverId) {
    eventType = 'Driver Assigned';
    description = `Driver was assigned to the order.`;
  } else if (status === 'Cancelled' && reason) {
    description = `Order cancelled. Reason: ${reason}`;
  }

  const { error: eventError } = await supabase
    .from('order_events')
    .insert({
      order_id: orderId,
      business_id: getTenantId(),
      event_type: eventType,
      description: description
    });
  if (eventError) console.error("Event error:", eventError);
}

// --- Notifications ---

export async function createNotification(userId: string, title: string, description: string) {
  const { error } = await supabase
    .from('notifications')
    .insert({ user_id: userId, title, description, business_id: getTenantId() });
    
  if (error) throw error;
}

export async function markNotificationRead(notificationId: string) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true }).eq('business_id', getTenantId())
    .eq('id', notificationId);
    
  if (error) throw error;
}

export async function fetchUserNotifications(userId: string) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('business_id', getTenantId())
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error("fetchUserNotifications DB Error:", error);
    throw error;
  }
  return data as Notification[];
}

// --- Users/Drivers ---

export async function fetchAllCustomers() {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('role', 'customer')
    .order('created_at', { ascending: false });
    
  if (error) throw error;
  return data;
}


export async function updateDriverLocation(userId: string, lat: number, lng: number) {
  const { error } = await supabase
    .from('users')
    .update({ latitude: lat, longitude: lng })
    .eq('id', userId);
    
  if (error) throw error;
}

export async function updateUserProfile(userId: string, updates: any) {
  const { error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId);
    
  if (error) throw error;
}

export async function toggleDriverStatus(driverId: string, isActive: boolean) {
  const { error } = await supabase
    .from('users')
    .update({ is_active: isActive })
    .eq('id', driverId);

  if (error) throw error;
}

export async function payDriverEarnings(driverId: string, currentPaid: number, amountToPay: number) {
  const { error } = await supabase
    .from('users')
    .update({ paid_earnings: currentPaid + amountToPay })
    .eq('id', driverId);

  if (error) throw error;
}

export async function getDriverByPhone(phone: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('phone', phone)
    .eq('role', 'delivery')
    .single();
  
  if (error && error.code !== 'PGRST116') {
    throw error;
  }
  
  return data;
}

export async function createDriver(data: any) {
  // Generate random email if not provided since it's required by schema
  const profile = useTenantStore.getState().profile;
  const email = data.email || `driver_${Date.now()}@${profile?.slug || "store"}.test`;
  const driverData = {
    ...data,
    email,
    role: 'delivery'
  };
  const { data: newDriver, error } = await supabase
    .from('users')
    .insert([driverData])
    .select()
    .single();
    
  if (error) {
    if (error.code === '23505') {
      if (error.message.includes('phone')) {
        throw new Error('This phone number is already registered.');
      } else if (error.message.includes('driver_code')) {
        throw new Error('Driver code collision. Please try again.');
      }
    }
    throw new Error(error.message || 'Failed to register. Please try again.');
  }
  return newDriver;
}

// --- Promotions ---

export async function fetchPromotions() {
  const { data, error } = await supabase
    .from('promotions')
    .select('*').eq('business_id', getTenantId())
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  return data as Promotion[];
}

export async function createPromotion(promoData: Partial<Promotion>) {
  const { data, error } = await supabase
    .from('promotions')
    .insert([{ ...promoData, business_id: getTenantId() }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updatePromotion(promoId: string, updates: Partial<Promotion>) {
  const { error } = await supabase
    .from('promotions')
    .update(updates).eq('business_id', getTenantId())
    .eq('id', promoId);

  if (error) throw error;
}

export async function deletePromotion(promoId: string) {
  // Soft delete
  const { error } = await supabase
    .from('promotions')
    .update({ is_archived: true, status: 'Disabled' }).eq('business_id', getTenantId())
    .eq('id', promoId);

  if (error) throw error;
}

// --- Feature Flags ---

export async function fetchFeatureFlags() {
  const { data, error } = await supabase
    .from('feature_flags')
    .select('*')
    .order('feature_name', { ascending: true });
  
  if (error) throw error;
  return data as { id: string, feature_name: string, is_enabled: boolean }[];
}

export async function updateFeatureFlag(id: string, is_enabled: boolean) {
  const { error } = await supabase
    .from('feature_flags')
    .update({ is_enabled })
    .eq('id', id);

  if (error) throw error;
}

// ------------------------------------------------------------------
// BUSINESS PROFILE
// ------------------------------------------------------------------

export async function getBusinessProfile() {
  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', getTenantId())
    .single();

  if (error) {
    console.error('Error fetching business profile:', error);
    return null;
  }
  return data;
}

export async function updateBusinessProfile(payload: { name?: string; support_phone?: string; address?: string; logo_url?: string | null; theme_color?: string; slug?: string }) {
  const { data, error } = await supabase
    .from('businesses')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', getTenantId())
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Note: validateCouponCode is removed, replaced by evaluatePromotions in lib/promotions.ts

// --- Drivers ---

export async function getDriverByAuthId(authId: string) {
  const { data, error } = await supabase
    .from('drivers')
    .select('*').eq('business_id', getTenantId())
    .eq('auth_user_id', authId)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function createDriverProfile(driverData: any) {
  const { data, error } = await supabase
    .from('drivers')
    .insert([{ ...driverData, business_id: getTenantId() }])
    .select()
    .single();

  if (error) {
    console.error("Supabase Insert Error in createDriverProfile:", error);
    console.error("Stringified Error:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    throw error;
  }
  return data;
}

export async function updateDriver(id: string, updates: any) {
  const { data, error } = await supabase
    .from('drivers')
    .update(updates).eq('business_id', getTenantId())
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function fetchAllDrivers() {
  const { data, error } = await supabase
    .from('drivers')
    .select('*').eq('business_id', getTenantId())
    .order('joined_at', { ascending: false });
  
  if (error) throw error;
  return data;
}
