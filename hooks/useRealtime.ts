"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Order, Product, Notification, fetchProducts, fetchCustomerOrders, fetchAllOrders, fetchUserNotifications, fetchPromotions } from '@/lib/db';
import { Promotion } from '@/lib/promotions';
import { useAuthStore } from '@/lib/auth-store';
import { useTenantStore } from '@/lib/tenant-store';
import { toast } from 'sonner';

import { fetchAllCustomers, fetchAllDrivers } from '@/lib/db';

export function useLivePromotions() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await fetchPromotions();
        if (mounted) {
          setPromotions(data);
          setLoading(false);
        }
      } catch (e) {
        console.error("Failed to load promotions", e);
        if (mounted) {
          setLoading(false);
          toast.error("Failed to sync promotions. Please check your connection.");
        }
      }
    };

    load();

    const channel = supabase
      .channel('public:promotions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'promotions' }, (payload) => {
        load();
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { promotions, loading };
}

export function useLiveProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await fetchProducts();
        if (mounted) {
          setProducts(data);
          setLoading(false);
        }
      } catch (e) {
        console.error("Failed to load products", e);
        if (mounted) {
          setLoading(false);
          toast.error("Failed to load products. Please check your connection.");
        }
      }
    };

    load();

    const channel = supabase
      .channel('public:products')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload) => {
        load(); // Quick reload on any change
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { products, setProducts, loading };
}

export function useLiveOrders() {
  const { user_id, role } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user_id || !role) return;
    let mounted = true;

    const load = async () => {
      try {
        let data;
        if (role === 'customer') {
          data = await fetchCustomerOrders(user_id);
        } else {
          // Admin and Driver fetch all (Driver filters locally or we can filter here)
          data = await fetchAllOrders();
        }
        
        if (mounted) {
          setOrders(data || []);
          setLoading(false);
        }
      } catch (e) {
        if (mounted) {
          setLoading(false);
          toast.error("Failed to load orders. Please check your connection.");
        }
      }
    };

    load();

    const channel = supabase
      .channel('public:orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        load(); // Refresh orders on change
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user_id, role]);

  return { orders, loading };
}

export function useLiveNotifications() {
  const { user_id } = useAuthStore();
  const tenantProfile = useTenantStore((s) => s.profile);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user_id || !tenantProfile) return;
    let mounted = true;

    const load = async () => {
      try {
        const data = await fetchUserNotifications(user_id);
        if (mounted) {
          setNotifications(data);
          setLoading(false);
        }
      } catch (e) {
        console.error("Failed to load notifications", e);
        if (mounted) {
          setLoading(false);
          toast.error("Failed to load notifications. Please check your connection.");
        }
      }
    };

    load();

    const channel = supabase
      .channel('public:notifications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user_id}` }, (payload) => {
        load();
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user_id]);

  return { notifications, loading };
}

export function useLiveDriverLocation(driverId: string | null) {
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if (!driverId) return;

    let mounted = true;
    
    // Initial fetch
    supabase.from('drivers').select('latitude, longitude').eq('id', driverId).single().then(({data}) => {
      if (mounted && data?.latitude && data?.longitude) {
        setLocation({lat: data.latitude, lng: data.longitude});
      }
    });

    const channel = supabase
      .channel(`driver_location_${driverId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'drivers', filter: `id=eq.${driverId}` }, (payload) => {
        if (payload.new.latitude && payload.new.longitude) {
          setLocation({lat: payload.new.latitude, lng: payload.new.longitude});
        }
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [driverId]);

  return location;
}

export function useLiveCustomers() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await fetchAllCustomers();
        if (mounted) {
          setCustomers(data || []);
          setLoading(false);
        }
      } catch (e) {
        if (mounted) setLoading(false);
      }
    };

    load();

    const channel = supabase
      .channel('public:users_customers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: "role=eq.customer" }, () => {
        load();
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { customers, loading };
}

export function useLiveDrivers() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await fetchAllDrivers();
        if (mounted) {
          setDrivers(data || []);
          setLoading(false);
        }
      } catch (e) {
        if (mounted) setLoading(false);
      }
    };

    load();

    const channel = supabase
      .channel('public:drivers')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, () => {
        load();
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { drivers, loading };
}
