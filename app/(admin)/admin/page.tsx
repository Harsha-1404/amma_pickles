"use client";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { 
  TrendingUp, TrendingDown, ShoppingCart, BarChart3, Package, Users, 
  Clock, CheckCircle2, Plus, ArrowRight, AlertTriangle,
  Bike, Star, Zap, Crown, Target, Activity
} from "lucide-react";
import { useLiveOrders, useLiveCustomers, useLiveProducts, useLiveDrivers } from "@/hooks/useRealtime";
import Link from "next/link";

// Utility
function isToday(dateStr: string) {
  const d = new Date(dateStr);
  const t = new Date();
  return d.toDateString() === t.toDateString();
}
function isThisWeek(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  return d >= weekAgo;
}
function isThisMonth(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

const COLORS = ['var(--color-brand)', '#3b82f6', '#a855f7', '#f97316', '#22c55e', '#ef4444', '#eab308'];

export default function AdminDashboard() {
  const { orders } = useLiveOrders();
  const { customers } = useLiveCustomers();
  const { products } = useLiveProducts();
  const { drivers } = useLiveDrivers();

  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o: any) => o.status !== "Cancelled");
    
    // Revenue
    const totalRevenue = activeOrders.reduce((s: number, o: any) => s + (o.total_amount || 0), 0);
    const todayRevenue = activeOrders.filter((o: any) => isToday(o.created_at)).reduce((s: number, o: any) => s + (o.total_amount || 0), 0);
    const weekRevenue = activeOrders.filter((o: any) => isThisWeek(o.created_at)).reduce((s: number, o: any) => s + (o.total_amount || 0), 0);
    const monthRevenue = activeOrders.filter((o: any) => isThisMonth(o.created_at)).reduce((s: number, o: any) => s + (o.total_amount || 0), 0);
    
    // Orders
    const todayOrders = orders.filter((o: any) => isToday(o.created_at)).length;
    const pendingOrders = orders.filter((o: any) => o.status === "Pending").length;
    const confirmedOrders = orders.filter((o: any) => o.status === "Confirmed").length;
    const assignedOrders = orders.filter((o: any) => o.status === "Assigned").length;
    const deliveredOrders = orders.filter((o: any) => o.status === "Delivered").length;
    const cancelledOrders = orders.filter((o: any) => o.status === "Cancelled").length;
    
    // Average Order Value
    const aov = activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;
    
    // Revenue by day (last 7 days)
    const revenueByDay: Record<string, number> = {};
    const ordersByDay: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('en-US', { weekday: 'short' });
      revenueByDay[key] = 0;
      ordersByDay[key] = 0;
    }
    activeOrders.forEach((o: any) => {
      const d = new Date(o.created_at);
      const key = d.toLocaleDateString('en-US', { weekday: 'short' });
      if (revenueByDay[key] !== undefined) {
        revenueByDay[key] += o.total_amount || 0;
        ordersByDay[key] += 1;
      }
    });
    const revenueChartData = Object.entries(revenueByDay).map(([name, revenue]) => ({ name, revenue, orders: ordersByDay[name] || 0 }));
    
    // Top products (from order_items)
    const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};
    activeOrders.forEach((o: any) => {
      (o.order_items || []).forEach((item: any) => {
        if (!productSales[item.product_name]) {
          productSales[item.product_name] = { name: item.product_name, qty: 0, revenue: 0 };
        }
        productSales[item.product_name].qty += item.quantity;
        productSales[item.product_name].revenue += item.price * item.quantity;
      });
    });
    const topProducts = Object.values(productSales).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    
    // Category distribution
    const categoryRevenue: Record<string, number> = {};
    activeOrders.forEach((o: any) => {
      (o.order_items || []).forEach((item: any) => {
        const product = products.find((p: any) => p.id === item.product_id);
        const cat = product?.category || "Other";
        categoryRevenue[cat] = (categoryRevenue[cat] || 0) + item.price * item.quantity;
      });
    });
    const categoryChartData = Object.entries(categoryRevenue).map(([name, value]) => ({ name, value }));
    
    // Status distribution for donut
    const statusData = [
      { name: "Pending", value: pendingOrders, color: "#f59e0b" },
      { name: "Confirmed", value: confirmedOrders, color: "#3b82f6" },
      { name: "Assigned", value: assignedOrders, color: "#a855f7" },
      { name: "Delivered", value: deliveredOrders, color: "#22c55e" },
      { name: "Cancelled", value: cancelledOrders, color: "#ef4444" },
    ].filter(d => d.value > 0);
    
    // Peak hours
    const hourCounts: number[] = new Array(24).fill(0);
    orders.forEach((o: any) => {
      const h = new Date(o.created_at).getHours();
      hourCounts[h]++;
    });
    const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
    
    // Driver stats
    const onlineDrivers = drivers.filter((d: any) => d.online_status === 'Online' && d.approval_status === 'Approved').length;
    const totalDrivers = drivers.filter((d: any) => d.approval_status === 'Approved').length;
    
    // Customer stats
    const newCustomersThisWeek = customers.filter((c: any) => isThisWeek(c.created_at)).length;
    
    // Low stock alerts
    const lowStockProducts = products.filter((p: any) => p.stock < 10 && p.is_active);
    
    // AI Insights
    const insights: string[] = [];
    if (todayRevenue > 0) insights.push(`₹${todayRevenue.toLocaleString()} revenue generated today`);
    if (pendingOrders > 0) insights.push(`${pendingOrders} orders waiting for confirmation`);
    if (lowStockProducts.length > 0) insights.push(`${lowStockProducts.length} products running low on stock`);
    if (topProducts.length > 0) insights.push(`${topProducts[0]?.name} is your best seller`);
    if (cancelledOrders > 0 && orders.length > 0) {
      const cancelRate = Math.round((cancelledOrders / orders.length) * 100);
      if (cancelRate > 15) insights.push(`⚠️ High cancellation rate: ${cancelRate}%`);
    }
    
    return {
      totalRevenue, todayRevenue, weekRevenue, monthRevenue,
      todayOrders, pendingOrders, confirmedOrders, assignedOrders, deliveredOrders, cancelledOrders,
      aov, revenueChartData, topProducts, categoryChartData, statusData,
      peakHour, onlineDrivers, totalDrivers, newCustomersThisWeek, lowStockProducts, insights
    };
  }, [orders, customers, products, drivers]);

  const card = (delay: number) => ({ initial: { opacity: 0, y: 15 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.4 } });

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-zinc-900">Operations Center</h1>
          <p className="text-zinc-400 font-medium text-sm mt-0.5">Real-time business intelligence dashboard</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/products" className="bg-white border border-zinc-200 text-zinc-700 px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-zinc-50 transition-colors shadow-sm text-sm">
            <Plus size={16} /> Add Product
          </Link>
          <Link href="/admin/orders" className="bg-zinc-900 text-brand px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-zinc-800 transition-colors shadow-md text-sm transition-all active:scale-95 hover:bg-zinc-800">
            <ShoppingCart size={16} /> Orders
          </Link>
        </div>
      </div>

      {/* AI Insights Banner */}
      {analytics.insights.length > 0 && (
        <motion.div {...card(0.05)} className="bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 rounded-2xl p-4 text-white overflow-hidden relative">
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-brand rounded-full blur-[60px] opacity-20" />
          <div className="flex items-center gap-2 mb-2">
            <Zap size={14} className="text-brand" />
            <span className="text-[10px] font-black uppercase tracking-wider text-brand">Business Insights</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
            {analytics.insights.map((insight, i) => (
              <span key={i} className="shrink-0 text-xs font-medium bg-white/10 backdrop-blur px-3 py-1.5 rounded-lg text-zinc-200">
                {insight}
              </span>
            ))}
          </div>
        </motion.div>
      )}

      {/* Revenue Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <motion.div {...card(0.1)} className="bg-zinc-900 rounded-2xl p-5 text-white relative overflow-hidden group hover:scale-[1.02] transition-transform">
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-brand rounded-full blur-[40px] opacity-20 group-hover:opacity-30 transition-opacity" />
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <BarChart3 size={16} className="text-brand" />
            </div>
          </div>
          <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">Today's Revenue</p>
          <h2 className="text-2xl font-black mt-0.5">₹{analytics.todayRevenue.toLocaleString()}</h2>
        </motion.div>

        <motion.div {...card(0.15)} className="bg-white border border-zinc-200 rounded-2xl p-5 relative overflow-hidden hover:shadow-md hover:scale-[1.02] transition-all">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
              <TrendingUp size={16} className="text-blue-500" />
            </div>
          </div>
          <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">This Week</p>
          <h2 className="text-2xl font-black text-zinc-900 mt-0.5">₹{analytics.weekRevenue.toLocaleString()}</h2>
        </motion.div>

        <motion.div {...card(0.2)} className="bg-white border border-zinc-200 rounded-2xl p-5 relative overflow-hidden hover:shadow-md hover:scale-[1.02] transition-all">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
              <Target size={16} className="text-purple-500" />
            </div>
          </div>
          <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">This Month</p>
          <h2 className="text-2xl font-black text-zinc-900 mt-0.5">₹{analytics.monthRevenue.toLocaleString()}</h2>
        </motion.div>

        <motion.div {...card(0.25)} className="bg-white border border-zinc-200 rounded-2xl p-5 relative overflow-hidden hover:shadow-md hover:scale-[1.02] transition-all">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center">
              <ShoppingCart size={16} className="text-emerald-500" />
            </div>
          </div>
          <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">Avg Order Value</p>
          <h2 className="text-2xl font-black text-zinc-900 mt-0.5">₹{analytics.aov}</h2>
        </motion.div>
      </div>

      {/* Orders Status Row */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
        {[
          { label: "Today", value: analytics.todayOrders, icon: <Clock size={14} />, color: "text-zinc-600", bg: "bg-zinc-50" },
          { label: "Pending", value: analytics.pendingOrders, icon: <Clock size={14} />, color: "text-amber-600", bg: "bg-amber-50" },
          { label: "Confirmed", value: analytics.confirmedOrders, icon: <CheckCircle2 size={14} />, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Assigned", value: analytics.assignedOrders, icon: <Bike size={14} />, color: "text-purple-600", bg: "bg-purple-50" },
          { label: "Delivered", value: analytics.deliveredOrders, icon: <Package size={14} />, color: "text-emerald-600", bg: "bg-emerald-50" },
          { label: "Cancelled", value: analytics.cancelledOrders, icon: <AlertTriangle size={14} />, color: "text-red-500", bg: "bg-red-50" },
        ].map((item, i) => (
          <motion.div key={item.label} {...card(0.3 + i * 0.03)} className={`${item.bg} rounded-xl p-3 text-center border border-zinc-100 hover:scale-[1.03] transition-transform`}>
            <div className={`flex items-center justify-center gap-1.5 ${item.color} mb-1`}>
              {item.icon}
              <span className="text-[10px] font-bold uppercase">{item.label}</span>
            </div>
            <p className={`text-xl font-black ${item.color}`}>{item.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Revenue Chart */}
        <motion.div {...card(0.4)} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-zinc-900 flex items-center gap-2 text-sm">
              <Activity size={16} className="text-zinc-400" />
              Revenue & Orders (Last 7 Days)
            </h3>
            <span className="text-[10px] font-bold text-zinc-400 bg-zinc-50 px-2 py-1 rounded-lg">LIVE</span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.revenueChartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor='var(--color-brand)' stopOpacity={0.6}/>
                    <stop offset="95%" stopColor='var(--color-brand)' stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#a1a1aa' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#a1a1aa' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.08)', fontWeight: 600, fontSize: '12px' }}
                  formatter={(value: any, name: any) => [name === 'revenue' ? `₹${value}` : value, name === 'revenue' ? 'Revenue' : 'Orders']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#18181b" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" activeDot={{ r: 5, fill: 'var(--color-brand)', stroke: '#18181b', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Order Status Donut */}
        <motion.div {...card(0.45)} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2 text-sm mb-4">
            <BarChart3 size={16} className="text-zinc-400" />
            Order Distribution
          </h3>
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.statusData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {analytics.statusData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px', fontWeight: 600 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            {analytics.statusData.map((item: any) => (
              <span key={item.name} className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-500">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name} ({item.value})
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Top Products */}
        <motion.div {...card(0.5)} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm lg:col-span-2">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2 text-sm mb-4">
            <Crown size={16} className="text-amber-500" />
            Top Products
          </h3>
          {analytics.topProducts.length === 0 ? (
            <p className="text-sm text-zinc-400 italic py-4">No sales data yet</p>
          ) : (
            <div className="space-y-2">
              {analytics.topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3 bg-zinc-50 rounded-xl p-3 hover:bg-zinc-100 transition-colors">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black ${
                    i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-zinc-200 text-zinc-700' : 'bg-zinc-100 text-zinc-500'
                  }`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-zinc-900 truncate">{p.name}</p>
                    <p className="text-[10px] text-zinc-400">{p.qty} sold</p>
                  </div>
                  <p className="text-sm font-black text-zinc-900">₹{p.revenue.toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Quick Stats */}
        <motion.div {...card(0.55)} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2 text-sm">
            <Users size={16} className="text-zinc-400" />
            People
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">Total Customers</span>
              <span className="text-sm font-black text-zinc-900">{customers.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">New This Week</span>
              <span className="text-sm font-black text-emerald-600">+{analytics.newCustomersThisWeek}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">Active Drivers</span>
              <span className="text-sm font-black text-zinc-900">{analytics.onlineDrivers}/{analytics.totalDrivers}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">Peak Hour</span>
              <span className="text-sm font-black text-zinc-900">{analytics.peakHour}:00</span>
            </div>
          </div>
          <Link href="/admin/customers" className="flex items-center gap-1 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition-colors pt-2 border-t border-zinc-100">
            View All <ArrowRight size={12} />
          </Link>
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div {...card(0.6)} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-zinc-900 flex items-center gap-2 text-sm">
            <AlertTriangle size={16} className="text-amber-500" />
            Stock Alerts
          </h3>
          {analytics.lowStockProducts.length === 0 ? (
            <div className="flex flex-col items-center py-4 text-center">
              <CheckCircle2 size={24} className="text-emerald-400 mb-2" />
              <p className="text-xs font-bold text-emerald-600">All products in stock</p>
            </div>
          ) : (
            <div className="space-y-2">
              {analytics.lowStockProducts.slice(0, 4).map((p: any) => (
                <div key={p.id} className="flex items-center justify-between bg-amber-50 rounded-xl px-3 py-2 border border-amber-100">
                  <span className="text-xs font-bold text-zinc-900 truncate">{p.name}</span>
                  <span className="text-xs font-black text-amber-600">{p.stock} left</span>
                </div>
              ))}
            </div>
          )}
          <Link href="/admin/products" className="flex items-center gap-1 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition-colors pt-2 border-t border-zinc-100">
            Manage Inventory <ArrowRight size={12} />
          </Link>
        </motion.div>
      </div>

    </div>
  );
}
