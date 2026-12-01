import React, { useEffect, useState } from 'react';
import { KeyRound, LogOut, Plus, ShieldCheck } from 'lucide-react';
import type { Order, OrderStatus, PaymentGatewayStatus, Product, ProductCategory } from '../types';
import { CATEGORIES, formatDateZA, formatZAR } from '../utils/format';

interface AdminScreenProps {
  adminToken: string | null;
  gateways: PaymentGatewayStatus[];
  onAdminTokenChange: (token: string | null) => void;
  onProductsChanged: () => void;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Order Placed',
  'Packed in Johannesburg',
  'Handed to Courier',
  'In Regional Transit',
  'Out for Delivery',
  'Delivered',
];

export const AdminScreen: React.FC<AdminScreenProps> = ({
  adminToken,
  gateways,
  onAdminTokenChange,
  onProductsChanged,
}) => {
  const [hasConfiguredPasscode, setHasConfiguredPasscode] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'orders' | 'catalog' | 'payments'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [metrics, setMetrics] = useState({
    totalRevenueZar: 0,
    totalOrders: 0,
    activeOrders: 0,
    totalProducts: 0,
    lowStockCount: 0,
    registeredCustomers: 0,
  });

  // New Product Form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('Hoodies');
  const [newPrice, setNewPrice] = useState('1650');
  const [newStock, setNewStock] = useState('20');
  const [newColorway, setNewColorway] = useState('Obsidian Black / Italian Trim');
  const [newIsNew, setNewIsNew] = useState(true);
  const [newIsBest, setNewIsBest] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/admin/status', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
      });
      const data = await res.json();
      setHasConfiguredPasscode(Boolean(data.hasConfiguredPasscode));
      if (!data.authenticated && adminToken) {
        onAdminTokenChange(null);
      }
    } catch {
      setHasConfiguredPasscode(true);
    }
  };

  const loadOverview = async (token: string) => {
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          onAdminTokenChange(null);
        }
        return;
      }
      const data = await res.json();
      setMetrics(data.metrics);
      setOrders(data.orders);
      setProducts(data.products);
    } catch {
      // Ignore transient load error
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
    }
  }, [adminToken]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    const endpoint = hasConfiguredPasscode ? '/api/admin/login' : '/api/admin/claim';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscodeInput('');
      setHasConfiguredPasscode(true);
      onAdminTokenChange(data.token);
    } catch {
      setAuthError('Could not connect to admin authentication service.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setActionNotice(`Updated order status to ${status}.`);
      loadOverview(adminToken);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: newName,
        category: newCategory,
        priceZar: Number(newPrice),
        stock: Number(newStock),
        colorway: newColorway,
        isNewArrival: newIsNew,
        isBestSeller: newIsBest,
      }),
    });
    if (res.ok) {
      setNewName('');
      setActionNotice('Added new garment to live catalog.');
      await loadOverview(adminToken);
      onProductsChanged();
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    if (!adminToken) return;
    const nextStock = Math.max(0, product.stock + delta);
    const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ stock: nextStock }),
    });
    if (res.ok) {
      await loadOverview(adminToken);
      onProductsChanged();
    }
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto py-6">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="w-11 h-11 rounded-xl bg-[#0A0A0B] text-white flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-extrabold text-[#0A0A0B]">
              {hasConfiguredPasscode === false ? 'Setup Admin Passcode' : 'Admin Dashboard Sign In'}
            </h1>
            <p className="text-sm text-zinc-600">
              {hasConfiguredPasscode === false
                ? 'First-run setup: choose an Admin passcode (min 6 characters) to claim store management access. You can override this anytime with ADMIN_PASSCODE in Secrets.'
                : 'Enter the NDWANGU 2.5 store administrator passcode to manage orders, inventory, and ZAR pricing.'}
            </p>
          </div>

          {authError && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-[#CD212A]/30 text-xs text-[#CD212A]">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">
                {hasConfiguredPasscode === false ? 'Create Admin Passcode' : 'Admin Passcode'}
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#008C45] transition-colors"
            >
              {authLoading
                ? 'Verifying...'
                : hasConfiguredPasscode === false
                ? 'Claim Admin Access'
                : 'Unlock Admin Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const productCategories = CATEGORIES.filter((c): c is ProductCategory => c !== 'All');

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs text-zinc-500">NDWANGU 2.5 Store Operations · South Africa</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A0A0B]">Admin Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => onAdminTokenChange(null)}
          className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-[#CD212A] hover:bg-red-50 self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Lock Admin</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Gross Revenue</p>
          <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#0A0A0B] mt-1">
            {formatZAR(metrics.totalRevenueZar)}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Active Orders</p>
          <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#008C45] mt-1">
            {metrics.activeOrders} / {metrics.totalOrders}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Catalog SKUs</p>
          <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#0A0A0B] mt-1">
            {metrics.totalProducts}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Low Stock SKUs</p>
          <p className="font-mono-num text-xl sm:text-2xl font-bold text-[#CD212A] mt-1">
            {metrics.lowStockCount}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
            tab === 'orders' ? 'bg-[#0A0A0B] text-white' : 'bg-white border border-zinc-200 text-zinc-700'
          }`}
        >
          Orders &amp; Dispatch ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
            tab === 'catalog' ? 'bg-[#0A0A0B] text-white' : 'bg-white border border-zinc-200 text-zinc-700'
          }`}
        >
          Catalog &amp; Stock ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('payments')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
            tab === 'payments' ? 'bg-[#0A0A0B] text-white' : 'bg-white border border-zinc-200 text-zinc-700'
          }`}
        >
          SA Payments &amp; Courier
        </button>
      </div>

      {actionNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-[#008C45]/30 text-xs font-medium text-[#008C45]">
          {actionNotice}
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className="font-mono-num font-bold text-[#0A0A0B]">{order.orderNumber}</span>
                    <span>·</span>
                    <span>{formatDateZA(order.createdAt)}</span>
                    <span>·</span>
                    <span>{order.address.fullName} ({order.address.city}, {order.address.province})</span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    Waybill {order.waybill} · {order.paymentProvider.toUpperCase()}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span className="font-mono-num text-sm font-bold text-[#0A0A0B]">
                    {formatZAR(order.totalZar)}
                  </span>
                  <select
                    aria-label={`Update status for ${order.orderNumber}`}
                    value={order.status}
                    onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                    className="min-h-[44px] px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-semibold text-[#0A0A0B]"
                  >
                    {ORDER_STATUS_OPTIONS.map((statusOpt) => (
                      <option key={statusOpt} value={statusOpt}>
                        {statusOpt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Catalog Tab */}
      {tab === 'catalog' && (
        <div className="space-y-6">
          <form onSubmit={handleAddProduct} className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#008C45]" />
              <h2 className="font-display text-xl font-bold text-[#0A0A0B]">Add New Kotini Product</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Product Name"
                className="min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                className="min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm"
              >
                {productCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                min={50}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Price (ZAR)"
                className="min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono-num"
              />
              <input
                required
                type="number"
                min={0}
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                placeholder="Initial Stock"
                className="min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono-num"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <input
                  type="text"
                  value={newColorway}
                  onChange={(e) => setNewColorway(e.target.value)}
                  placeholder="Colorway"
                  className="min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs"
                />
                <label className="inline-flex items-center gap-1.5 font-medium">
                  <input type="checkbox" checked={newIsNew} onChange={(e) => setNewIsNew(e.target.checked)} className="accent-[#008C45]" />
                  <span>New Arrival</span>
                </label>
                <label className="inline-flex items-center gap-1.5 font-medium">
                  <input type="checkbox" checked={newIsBest} onChange={(e) => setNewIsBest(e.target.checked)} className="accent-[#008C45]" />
                  <span>Best Seller</span>
                </label>
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#008C45] text-white text-xs font-semibold hover:bg-[#007338]"
              >
                Publish Product
              </button>
            </div>
          </form>

          <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100">
            {products.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500">
                    {p.sku} · {p.category}
                  </p>
                  <p className="text-sm font-semibold text-[#0A0A0B] truncate">{p.name}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="font-mono-num text-sm font-semibold text-[#0A0A0B]">
                    {formatZAR(p.priceZar)}
                  </span>
                  <div className="inline-flex items-center border border-zinc-200 rounded-xl bg-zinc-50">
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(p, -1)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center font-semibold"
                    >
                      −
                    </button>
                    <span className="font-mono-num px-3 text-xs font-semibold">{p.stock} left</span>
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(p, 1)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payments & Courier Readiness Tab */}
      {tab === 'payments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {gateways.map((gw) => (
            <div key={gw.id} className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#0A0A0B]">{gw.name}</h3>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#008C45]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{gw.configured ? 'Live Env Configured' : 'Checkout Adapter Ready'}</span>
                </span>
              </div>
              <p className="text-xs text-zinc-600">{gw.methods}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
