import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  Globe,
  Lock,
  LogOut,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Settings,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import type {
  ContactSubmission,
  CurrencyInfo,
  OrderRecord,
  OrderStatus,
  Product,
  ShippingZone,
  StoreSettings,
  SupportContact,
} from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';

interface DashboardData {
  metrics: {
    totalSalesUsd: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalCustomers: number;
    newsletterCount: number;
    inquiriesCount: number;
  };
  revenueSeries: Array<{ month: string; revenueUsd: number }>;
  bestSellers: Array<{ productId: string; name: string; sku: string; units: number; revenueUsd: number }>;
  recentOrders: OrderRecord[];
  inquiries: ContactSubmission[];
}

export const AdminPage: React.FC = () => {
  const {
    adminToken,
    setAdminToken,
    categories,
    settings,
    shippingZones,
    currencies,
    supportContacts,
    refreshBootstrap,
  } = useStore();

  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; mode: string } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'logistics' | 'settings'>('overview');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [printingOrder, setPrintingOrder] = useState<OrderRecord | null>(null);

  // Product editor state
  const [editingProd, setEditingProd] = useState<Partial<Product> | null>(null);

  // Local editable settings state
  const [editSettings, setEditSettings] = useState<StoreSettings | null>(null);
  const [editZones, setEditZones] = useState<ShippingZone[]>([]);
  const [editCurrencies, setEditCurrencies] = useState<CurrencyInfo[]>([]);
  const [editContacts, setEditContacts] = useState<SupportContact[]>([]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ configured: boolean; mode: string }>('/api/admin/status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (settings) setEditSettings(structuredClone(settings));
    if (shippingZones.length) setEditZones(structuredClone(shippingZones));
    if (currencies.length) setEditCurrencies(structuredClone(currencies));
    if (supportContacts.length) setEditContacts(structuredClone(supportContacts));
  }, [settings, shippingZones, currencies, supportContacts]);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    try {
      const [dash, prodRes, ordRes] = await Promise.all([
        apiRequest<DashboardData>('/api/admin/dashboard', { token: adminToken }),
        apiRequest<{ products: Product[] }>('/api/admin/products', { token: adminToken }),
        apiRequest<{ orders: OrderRecord[] }>('/api/admin/orders', { token: adminToken }),
      ]);
      setDashboard(dash);
      setProducts(prodRes.products);
      setOrders(ordRes.orders);
    } catch (err) {
      console.error('Admin fetch error:', err);
    }
  }, [adminToken]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = adminStatus?.mode === 'unclaimed' ? '/api/admin/claim' : '/api/admin/login';
    try {
      const res = await apiRequest<{ token: string }>(endpoint, {
        method: 'POST',
        body: { passcode },
      });
      setAdminToken(res.token);
      setPasscode('');
      setAdminStatus({ configured: true, mode: 'claimed' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingProd) return;
    try {
      if (editingProd.id) {
        await apiRequest(`/api/admin/products/${editingProd.id}`, {
          method: 'PUT',
          token: adminToken,
          body: editingProd,
        });
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          token: adminToken,
          body: editingProd,
        });
      }
      setEditingProd(null);
      await Promise.all([loadAdminData(), refreshBootstrap()]);
      setSaveNotice('Product catalog updated.');
      window.setTimeout(() => setSaveNotice(null), 2500);
    } catch (err) {
      setSaveNotice(err instanceof Error ? err.message : 'Product save failed.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', token: adminToken });
    await Promise.all([loadAdminData(), refreshBootstrap()]);
  };

  const handleOrderUpdate = async (
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: OrderRecord['paymentStatus'] },
  ) => {
    if (!adminToken) return;
    await apiRequest(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      token: adminToken,
      body: patch,
    });
    await loadAdminData();
  };

  const handleExportCsv = async () => {
    if (!adminToken) return;
    const res = await fetch('/api/admin/orders/export', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'maison-alnoor-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveGlobalSettings = async () => {
    if (!adminToken || !editSettings) return;
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        token: adminToken,
        body: {
          settings: editSettings,
          shippingZones: editZones,
          currencies: editCurrencies,
          supportContacts: editContacts,
        },
      });
      await refreshBootstrap();
      setSaveNotice('All store settings persisted to database.');
      window.setTimeout(() => setSaveNotice(null), 3000);
    } catch (err) {
      setSaveNotice(err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const handleRefreshRates = async () => {
    if (!adminToken) return;
    const res = await apiRequest<{ currencies: CurrencyInfo[]; source: string }>(
      '/api/admin/exchange-rates/refresh',
      { method: 'POST', token: adminToken },
    );
    setEditCurrencies(res.currencies);
    await refreshBootstrap();
    setSaveNotice(`Exchange rates refreshed (${res.source}).`);
    window.setTimeout(() => setSaveNotice(null), 3000);
  };

  // ADMIN LOGIN OR FIRST-RUN CLAIM GATE
  if (!adminToken) {
    const isUnclaimed = adminStatus?.mode === 'unclaimed';
    return (
      <div className="pt-[132px] pb-24 max-w-md mx-auto px-6">
        <div className="bg-white border border-[#E6E1D8] p-8 space-y-5 shadow-sm">
          <div className="w-11 h-11 bg-[#FAF9F6] border border-[#E6E1D8] flex items-center justify-center text-[#8C7248]">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#8C7248]">
              Maison Al-Noor Executive Portal
            </p>
            <h1 className="font-editorial text-3xl text-[#171614] mt-1">
              {isUnclaimed ? 'First-Run Admin Setup' : 'Administrator Sign In'}
            </h1>
            <p className="text-xs text-[#68635B] mt-2 leading-relaxed">
              {isUnclaimed
                ? 'Choose an administrator passcode (minimum 8 characters) to claim ownership of this storefront. It is hashed with scrypt on the server and locked once set.'
                : 'Enter your administrator passcode to manage products, MOQ rules, international shipping zones, orders, and store configuration.'}
            </p>
          </div>

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-[#68635B] mb-1.5">
                {isUnclaimed ? 'Set Admin Passcode (min 8 chars)' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
              />
            </div>
            {authError && <p className="text-xs text-[#9E2A2B]">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-[#171614] text-white hover:bg-[#2E2C28] py-3.5 text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
            >
              {isUnclaimed ? 'Claim Admin Access' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const maxRev = Math.max(1, ...(dashboard?.revenueSeries.map((r) => r.revenueUsd) || [1]));

  return (
    <div className="pt-[116px] pb-24 max-w-[1440px] mx-auto px-6 lg:px-12">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6E1D8] mb-8">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-1">
            Maison Al-Noor Operations
          </p>
          <h1 className="font-editorial text-4xl text-[#171614]">Executive Admin Dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          {saveNotice && (
            <span className="text-xs text-[#2E5E3E] font-medium">{saveNotice}</span>
          )}
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E6E1D8] bg-white text-xs hover:border-[#171614] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Portal</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-[#E6E1D8] mb-8 text-xs uppercase tracking-[0.14em]">
        {(
          [
            ['overview', 'Overview', BarChart3],
            ['products', `Products (${products.length})`, Package],
            ['orders', `Orders (${orders.length})`, ShoppingCart],
            ['logistics', 'Shipping & Currencies', Truck],
            ['settings', 'Global Settings & MOQ', Settings],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`pb-3 inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              tab === id
                ? 'border-[#171614] text-[#171614] font-semibold'
                : 'border-transparent text-[#68635B] hover:text-[#171614]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 1. OVERVIEW TAB */}
      {tab === 'overview' && dashboard && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              ['Total Sales (USD)', `$${dashboard.metrics.totalSalesUsd.toLocaleString()}`],
              ['Total Orders', String(dashboard.metrics.totalOrders)],
              ['Pending / Active', String(dashboard.metrics.pendingOrders)],
              ['Completed / Shipped', String(dashboard.metrics.completedOrders)],
              ['Clients', String(dashboard.metrics.totalCustomers)],
            ].map(([label, val]) => (
              <div key={label} className="bg-white border border-[#E6E1D8] p-5">
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#68635B]">{label}</div>
                <div className="font-editorial text-3xl text-[#171614] mt-2 tabular-nums">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Revenue Bar Chart */}
            <div className="lg:col-span-7 bg-white border border-[#E6E1D8] p-6">
              <h2 className="font-editorial text-2xl text-[#171614] mb-6">
                6-Month International Revenue (USD)
              </h2>
              <div className="h-56 flex items-end justify-between gap-4 pt-4">
                {dashboard.revenueSeries.map((pt) => {
                  const pct = Math.max(8, Math.round((pt.revenueUsd / maxRev) * 100));
                  return (
                    <div key={pt.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-sku text-[#68635B]">
                        ${Math.round(pt.revenueUsd / 1000)}k
                      </span>
                      <div className="w-full max-w-[44px] bg-[#171614] hover:bg-[#8C7248] transition-colors" style={{ height: `${pct}%` }} />
                      <span className="text-xs text-[#68635B]">{pt.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Best Sellers */}
            <div className="lg:col-span-5 bg-white border border-[#E6E1D8] p-6">
              <h2 className="font-editorial text-2xl text-[#171614] mb-4">Best-Selling Designs</h2>
              <div className="divide-y divide-[#F0ECE4] text-xs">
                {dashboard.bestSellers.map((bs) => (
                  <div key={bs.productId} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-[#171614]">{bs.name}</div>
                      <div className="font-sku text-[11px] text-[#68635B]">{bs.sku}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-semibold">${bs.revenueUsd.toLocaleString()}</div>
                      <div className="text-[#68635B]">{bs.units} pcs</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCTS CRUD TAB */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-editorial text-2xl">Catalog & MOQ Management</h2>
            <button
              type="button"
              onClick={() =>
                setEditingProd({
                  name: '',
                  sku: `MAN-NEW-${Math.floor(100 + Math.random() * 900)}`,
                  categorySlug: 'abayas',
                  basePriceUsd: 165,
                  weightKg: 1.0,
                  moq: 5,
                  stock: 200,
                  description: '',
                  images: ['/src/assets/images/product_abaya_obsidian_1797700133956.jpg'],
                  isNewArrival: true,
                  isBestSeller: false,
                  isLuxury: false,
                })
              }
              className="bg-[#171614] text-white px-5 py-2.5 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Design
            </button>
          </div>

          {editingProd && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-[#171614] p-6 space-y-4"
            >
              <h3 className="font-editorial text-2xl">
                {editingProd.id ? `Edit ${editingProd.name}` : 'Create New Couture Design'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block text-[#68635B] mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={editingProd.name || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                    className="w-full border border-[#E6E1D8] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[#68635B] mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={editingProd.sku || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })}
                    className="w-full border border-[#E6E1D8] px-3 py-2 font-sku"
                  />
                </div>
                <div>
                  <label className="block text-[#68635B] mb-1">Category</label>
                  <select
                    value={editingProd.categorySlug || 'abayas'}
                    onChange={(e) => setEditingProd({ ...editingProd, categorySlug: e.target.value })}
                    className="w-full border border-[#E6E1D8] px-3 py-2 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#68635B] mb-1">Base Price (USD)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingProd.basePriceUsd ?? 150}
                    onChange={(e) => setEditingProd({ ...editingProd, basePriceUsd: Number(e.target.value) })}
                    className="w-full border border-[#E6E1D8] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[#68635B] mb-1">Product MOQ (Pieces: 4, 5, 6, 12, 24, 50, 100)</label>
                  <input
                    type="number"
                    min={1}
                    value={editingProd.moq ?? 5}
                    onChange={(e) => setEditingProd({ ...editingProd, moq: Number(e.target.value) })}
                    className="w-full border border-[#E6E1D8] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[#68635B] mb-1">Weight (KG: 0.5, 1, 1.5, custom)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    value={editingProd.weightKg ?? 1.0}
                    onChange={(e) => setEditingProd({ ...editingProd, weightKg: Number(e.target.value) })}
                    className="w-full border border-[#E6E1D8] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[#68635B] mb-1">Stock Available</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProd.stock ?? 100}
                    onChange={(e) => setEditingProd({ ...editingProd, stock: Number(e.target.value) })}
                    className="w-full border border-[#E6E1D8] px-3 py-2 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#68635B] mb-1">Primary Image URL</label>
                  <input
                    type="text"
                    value={editingProd.images?.[0] || ''}
                    onChange={(e) => setEditingProd({ ...editingProd, images: [e.target.value] })}
                    className="w-full border border-[#E6E1D8] px-3 py-2"
                  />
                </div>
              </div>
              <div className="text-xs">
                <label className="block text-[#68635B] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingProd.description || ''}
                  onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })}
                  className="w-full border border-[#E6E1D8] px-3 py-2"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="bg-[#171614] text-white px-6 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Save Design
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProd(null)}
                  className="border border-[#E6E1D8] px-6 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E6E1D8] overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#E6E1D8] text-[#68635B] bg-[#FAF9F6]">
                  <th className="p-3.5">Design</th>
                  <th className="p-3.5">SKU</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Base USD</th>
                  <th className="p-3.5">MOQ</th>
                  <th className="p-3.5">Weight</th>
                  <th className="p-3.5">Stock</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]">
                    <td className="p-3.5 font-medium text-[#171614] flex items-center gap-3">
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-12 object-cover object-top bg-[#F2EFEA]"
                      />
                      <span>{p.name}</span>
                    </td>
                    <td className="p-3.5 font-sku">{p.sku}</td>
                    <td className="p-3.5">{p.categoryName}</td>
                    <td className="p-3.5">${p.basePriceUsd}</td>
                    <td className="p-3.5 font-semibold text-[#8C7248]">{p.moq} pcs</td>
                    <td className="p-3.5">{p.weightKg} kg</td>
                    <td className="p-3.5">{p.stock}</td>
                    <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingProd(structuredClone(p))}
                        className="text-[#171614] underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p.id)}
                        className="text-[#9E2A2B] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-editorial text-2xl">International Orders</h2>
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              className="border border-[#171614] bg-white px-4 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="bg-white border border-[#E6E1D8] overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#E6E1D8] text-[#68635B] bg-[#FAF9F6]">
                  <th className="p-3.5">Order #</th>
                  <th className="p-3.5">Client</th>
                  <th className="p-3.5">Destination</th>
                  <th className="p-3.5">Pieces / Wt</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAF9F6]">
                    <td className="p-3.5 font-sku font-medium text-[#171614]">{o.orderNumber}</td>
                    <td className="p-3.5">
                      <div className="font-medium text-[#171614]">{o.customerName}</div>
                      <div className="text-[#68635B]">{o.customerEmail}</div>
                    </td>
                    <td className="p-3.5">
                      {o.shippingAddress.city}, {o.shippingAddress.countryCode}
                    </td>
                    <td className="p-3.5">
                      {o.totalPieces} pcs · {o.totalWeightKg} kg
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold">${o.grandTotalUsd.toFixed(2)} USD</div>
                      <div className="text-[11px] text-[#68635B]">
                        {o.currencySymbol}
                        {o.grandTotalCurrency} ({o.paymentMethod})
                      </div>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={o.paymentStatus}
                        onChange={(e) =>
                          void handleOrderUpdate(o.id, {
                            paymentStatus: e.target.value as OrderRecord['paymentStatus'],
                          })
                        }
                        className="border border-[#E6E1D8] bg-white px-2 py-1 text-xs"
                      >
                        <option value="pending">Pending</option>
                        <option value="awaiting_transfer">Awaiting Wire</option>
                        <option value="paid">Paid</option>
                        <option value="failed">Failed</option>
                      </select>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={o.status}
                        onChange={(e) =>
                          void handleOrderUpdate(o.id, { status: e.target.value as OrderStatus })
                        }
                        className="border border-[#E6E1D8] bg-white px-2 py-1 text-xs"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="in_production">In Production</option>
                        <option value="shipped">Shipped</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setPrintingOrder(o)}
                        className="inline-flex items-center gap-1 text-[#8C7248] hover:text-[#171614] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {printingOrder && (
            <div className="bg-white border border-[#171614] p-8 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-editorial text-2xl">
                    COMMERCIAL INVOICE · #{printingOrder.orderNumber}
                  </div>
                  <div className="text-xs text-[#68635B]">
                    {printingOrder.customerName} ({printingOrder.customerEmail}) ·{' '}
                    {printingOrder.shippingAddress.addressLine1}, {printingOrder.shippingAddress.city},{' '}
                    {printingOrder.shippingAddress.countryCode}
                  </div>
                </div>
                <div className="flex gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-[#171614] text-white px-4 py-2 text-xs cursor-pointer"
                  >
                    Print Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintingOrder(null)}
                    className="border border-[#E6E1D8] px-4 py-2 text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="text-xs space-y-1 border-t border-[#E6E1D8] pt-3 tabular-nums">
                {printingOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.sku} — {it.productName} ({it.size}, {it.colorLabel}, {it.fabricLabel}) × {it.quantity}
                    </span>
                    <span>${it.lineTotalUsd.toFixed(2)} USD</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[#F0ECE4] flex justify-between font-semibold">
                  <span>
                    Grand Total (incl. ${printingOrder.shippingCostUsd} shipping & ${printingOrder.paymentFeeUsd} fee)
                  </span>
                  <span>${printingOrder.grandTotalUsd.toFixed(2)} USD</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. SHIPPING & CURRENCIES TAB */}
      {tab === 'logistics' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-editorial text-2xl">International Shipping Zones & Weight Rates</h2>
            <button
              type="button"
              onClick={() => void handleSaveGlobalSettings()}
              className="bg-[#171614] text-white px-5 py-2.5 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Logistics
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {editZones.map((zone, zIdx) => (
              <div key={zone.id} className="bg-white border border-[#E6E1D8] p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-editorial text-2xl text-[#171614]">{zone.name}</div>
                    <div className="text-[#68635B]">{zone.description}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#68635B] mb-1">Standard Estimate</label>
                    <input
                      type="text"
                      value={zone.standardDays}
                      onChange={(e) => {
                        const copy = [...editZones];
                        copy[zIdx].standardDays = e.target.value;
                        setEditZones(copy);
                      }}
                      className="w-full border border-[#E6E1D8] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[#68635B] mb-1">Express Estimate</label>
                    <input
                      type="text"
                      value={zone.expressDays}
                      onChange={(e) => {
                        const copy = [...editZones];
                        copy[zIdx].expressDays = e.target.value;
                        setEditZones(copy);
                      }}
                      className="w-full border border-[#E6E1D8] px-2.5 py-1.5"
                    />
                  </div>
                </div>

                <table className="w-full text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E6E1D8] text-[#68635B]">
                      <th className="py-1.5">Up to KG</th>
                      <th className="py-1.5">Standard (USD)</th>
                      <th className="py-1.5">Express (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4]">
                    {zone.brackets.map((b, bIdx) => (
                      <tr key={bIdx}>
                        <td className="py-1.5 font-medium">{b.maxKg} kg</td>
                        <td className="py-1.5">
                          <input
                            type="number"
                            value={b.standardUsd}
                            onChange={(e) => {
                              const copy = [...editZones];
                              copy[zIdx].brackets[bIdx].standardUsd = Number(e.target.value);
                              setEditZones(copy);
                            }}
                            className="w-20 border border-[#E6E1D8] px-2 py-1"
                          />
                        </td>
                        <td className="py-1.5">
                          <input
                            type="number"
                            value={b.expressUsd}
                            onChange={(e) => {
                              const copy = [...editZones];
                              copy[zIdx].brackets[bIdx].expressUsd = Number(e.target.value);
                              setEditZones(copy);
                            }}
                            className="w-20 border border-[#E6E1D8] px-2 py-1"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          {/* Currencies & Exchange Rates */}
          <div className="bg-white border border-[#E6E1D8] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#8C7248]" />
                <h3 className="font-editorial text-2xl">International Currencies (Base USD)</h3>
              </div>
              <button
                type="button"
                onClick={() => void handleRefreshRates()}
                className="border border-[#171614] px-4 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync Live Rates
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs tabular-nums">
              {editCurrencies.map((c, idx) => (
                <div key={c.code} className="border border-[#E6E1D8] p-3 space-y-1.5">
                  <div className="font-semibold text-[#171614]">
                    {c.code} ({c.symbol.trim()})
                  </div>
                  <div className="text-[11px] text-[#68635B]">{c.name}</div>
                  <input
                    type="number"
                    step="0.0001"
                    disabled={c.code === 'USD'}
                    value={c.rateFromUsd}
                    onChange={(e) => {
                      const copy = [...editCurrencies];
                      copy[idx].rateFromUsd = Number(e.target.value);
                      setEditCurrencies(copy);
                    }}
                    className="w-full border border-[#E6E1D8] px-2 py-1 bg-[#FAF9F6]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. GLOBAL SETTINGS, MOQ, FEES & WHATSAPP TAB */}
      {tab === 'settings' && editSettings && (
        <div className="space-y-8 max-w-4xl">
          <div className="bg-white border border-[#E6E1D8] p-6 sm:p-8 space-y-5 text-xs">
            <h2 className="font-editorial text-2xl text-[#171614]">
              Wholesale MOQ & Payment Gateway Rules
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-[#68635B] mb-1.5">
                  Cart-Wide Minimum Order Quantity (Pieces, e.g. 12, 24, 36)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editSettings.cartMoq}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, cartMoq: Number(e.target.value) })
                  }
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#68635B] mb-1.5">
                  PayPal & Credit Card Fee (%) — Bank Transfer always 0%
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step="0.5"
                  value={editSettings.paymentFeePercent}
                  onChange={(e) =>
                    setEditSettings({ ...editSettings, paymentFeePercent: Number(e.target.value) })
                  }
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E6E1D8]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editSettings.popup.enabled}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      popup: { ...editSettings.popup, enabled: e.target.checked },
                    })
                  }
                  className="accent-[#171614]"
                />
                <span>Enable Promotional Popup</span>
              </label>
              <div>
                <label className="block text-[#68635B] mb-1">Popup Delay (Seconds)</label>
                <input
                  type="number"
                  min={10}
                  value={editSettings.popup.delaySeconds}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      popup: { ...editSettings.popup, delaySeconds: Number(e.target.value) },
                    })
                  }
                  className="w-full border border-[#E6E1D8] px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block text-[#68635B] mb-1">Cooldown (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={editSettings.popup.cooldownDays}
                  onChange={(e) =>
                    setEditSettings({
                      ...editSettings,
                      popup: { ...editSettings.popup, cooldownDays: Number(e.target.value) },
                    })
                  }
                  className="w-full border border-[#E6E1D8] px-3 py-1.5"
                />
              </div>
            </div>
          </div>

          {/* WhatsApp Support Contacts */}
          <div className="bg-white border border-[#E6E1D8] p-6 sm:p-8 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#171614]">
                WhatsApp Support Contacts ({editContacts.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditContacts([
                    ...editContacts,
                    {
                      id: `wa-${Date.now()}`,
                      name: 'New Specialist',
                      department: 'Client Concierge',
                      countryCode: '+971',
                      phoneNumber: '501000000',
                      availability: '09:00 – 19:00',
                    },
                  ])
                }
                className="border border-[#171614] px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Number
              </button>
            </div>
            <div className="space-y-3">
              {editContacts.map((c, idx) => (
                <div key={c.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border border-[#F0ECE4] p-3">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) => {
                      const next = [...editContacts];
                      next[idx].name = e.target.value;
                      setEditContacts(next);
                    }}
                    placeholder="Name"
                    className="sm:col-span-3 border border-[#E6E1D8] px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={c.department}
                    onChange={(e) => {
                      const next = [...editContacts];
                      next[idx].department = e.target.value;
                      setEditContacts(next);
                    }}
                    placeholder="Department"
                    className="sm:col-span-4 border border-[#E6E1D8] px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={c.countryCode}
                    onChange={(e) => {
                      const next = [...editContacts];
                      next[idx].countryCode = e.target.value;
                      setEditContacts(next);
                    }}
                    placeholder="+971"
                    className="sm:col-span-2 border border-[#E6E1D8] px-2.5 py-1.5 font-sku"
                  />
                  <input
                    type="text"
                    value={c.phoneNumber}
                    onChange={(e) => {
                      const next = [...editContacts];
                      next[idx].phoneNumber = e.target.value;
                      setEditContacts(next);
                    }}
                    placeholder="501234567"
                    className="sm:col-span-2 border border-[#E6E1D8] px-2.5 py-1.5 font-sku"
                  />
                  <button
                    type="button"
                    onClick={() => setEditContacts(editContacts.filter((x) => x.id !== c.id))}
                    className="sm:col-span-1 text-[#9E2A2B] flex justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleSaveGlobalSettings()}
            className="bg-[#171614] text-white hover:bg-[#2E2C28] px-8 py-4 text-xs font-semibold tracking-[0.16em] uppercase inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Persist All Settings
          </button>
        </div>
      )}
    </div>
  );
};
