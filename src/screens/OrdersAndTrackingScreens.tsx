import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Package, Search, Truck } from 'lucide-react';
import type { CustomerUser, Order, PublicTrackingResult, ScreenId } from '../types';
import { formatDateZA, formatZAR } from '../utils/format';

interface MyOrdersScreenProps {
  user: CustomerUser | null;
  orders: Order[];
  onTrackOrder: (orderNumber: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const MyOrdersScreen: React.FC<MyOrdersScreenProps> = ({
  user,
  orders,
  onTrackOrder,
  onNavigate,
}) => {
  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs text-zinc-500">
            {user ? `Signed in as ${user.fullName}` : 'Recent Session & Guest Orders'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A0A0B]">My Orders</h1>
        </div>
        <div className="flex items-center gap-3">
          {!user && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-[#0A0A0B] hover:border-[#0A0A0B]"
            >
              Sign In for Full History
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('tracking')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold hover:bg-[#008C45] transition-colors"
          >
            Track by Order Number
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-zinc-100 flex items-center justify-center text-[#0A0A0B]">
            <Package className="w-5 h-5" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#0A0A0B]">No Orders Found Yet</h2>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            {user
              ? 'Orders placed while signed in will appear here with instant courier tracking.'
              : 'Place an order or sign in to view your order history. You can also track any reference like NDW-2026-1042.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#008C45] text-white text-xs font-semibold"
            >
              Shop Collection
            </button>
            <button
              type="button"
              onClick={() => onTrackOrder('NDW-2026-1042')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-[#0A0A0B]"
            >
              Track Sample Order NDW-2026-1042
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2.5 text-xs text-zinc-500">
                    <span className="font-mono-num font-semibold text-[#0A0A0B]">{order.orderNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateZA(order.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{order.address.province}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#008C45]">{order.status}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-left sm:text-right">
                    <div className="font-mono-num text-base font-bold text-[#0A0A0B]">
                      {formatZAR(order.totalZar)}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {order.paymentProvider.toUpperCase()} · {order.courierPartner}
                      {order.kotiniPointsEarned && order.kotiniPointsEarned > 0
                        ? ` · +${order.kotiniPointsEarned} Kotini Pts`
                        : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTrackOrder(order.orderNumber)}
                    className="min-h-[44px] px-4 py-2 inline-flex items-center gap-1.5 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold hover:bg-[#008C45] transition-colors whitespace-nowrap"
                  >
                    <span>Track Parcel</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-zinc-600">
                {order.items.map((item, idx) => (
                  <span key={`${order.id}-${idx}`}>
                    {item.quantity}× {item.name} ({item.size})
                    {idx < order.items.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface OrderTrackingScreenProps {
  initialOrderNumber: string | null;
  onNavigate: (screen: ScreenId) => void;
}

export const OrderTrackingScreen: React.FC<OrderTrackingScreenProps> = ({
  initialOrderNumber,
  onNavigate,
}) => {
  const [query, setQuery] = useState(initialOrderNumber || 'NDW-2026-1042');
  const [tracking, setTracking] = useState<PublicTrackingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTracking = async (orderRef: string) => {
    const clean = orderRef.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setTracking(null);
        setError(data.error || 'Order not found.');
        return;
      }
      setTracking(data.tracking);
    } catch {
      setError('Could not connect to courier tracking service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = initialOrderNumber || 'NDW-2026-1042';
    setQuery(target);
    fetchTracking(target);
  }, [initialOrderNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(query);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs text-zinc-500">South African Courier Dispatch · Waybill Lookup</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A0A0B]">Order Tracking</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="min-h-[40px] text-xs font-semibold text-[#008C45] hover:underline text-left"
        >
          Back to My Orders
        </button>
      </div>

      {/* Lookup Form */}
      <form onSubmit={handleSearch} className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Order Number (e.g. NDW-2026-1042)"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono-num text-sm uppercase focus:outline-none focus:border-[#0A0A0B]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#008C45] transition-colors whitespace-nowrap"
        >
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-[#CD212A]/30 text-sm text-[#CD212A]">
          {error}
        </div>
      )}

      {tracking && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Timeline */}
          <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-4">
              <div>
                <p className="text-xs text-zinc-500">Order Reference</p>
                <h2 className="font-mono-num text-xl font-bold text-[#0A0A0B]">{tracking.orderNumber}</h2>
                <p className="text-xs text-zinc-600 mt-1">
                  Destination: {tracking.city}, {tracking.province}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-zinc-500">Current Status</p>
                <p className="text-base font-bold text-[#008C45]">{tracking.status}</p>
                <p className="font-mono-num text-xs text-zinc-500 mt-0.5">
                  Waybill {tracking.waybill}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {tracking.timeline.map((stage, idx) => {
                const completed = Boolean(stage.timestamp);
                const isLast = idx === tracking.timeline.length - 1;
                return (
                  <div key={stage.step} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                          completed
                            ? 'bg-[#008C45] border-[#008C45] text-white'
                            : 'bg-zinc-50 border-zinc-300 text-zinc-400'
                        }`}
                      >
                        {completed ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </div>
                      {!isLast && (
                        <div className={`w-0.5 flex-1 my-1 ${completed ? 'bg-[#008C45]' : 'bg-zinc-200'}`} />
                      )}
                    </div>

                    <div className="pb-4 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            completed ? 'text-[#0A0A0B]' : 'text-zinc-400'
                          }`}
                        >
                          {stage.step}
                        </span>
                        {stage.timestamp && (
                          <span className="font-mono-num text-xs text-zinc-500">
                            {formatDateZA(stage.timestamp)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">{stage.note}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Parcel & Receipt Summary */}
          <aside className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#008C45]" />
              <h3 className="font-display text-xl font-bold text-[#0A0A0B]">Courier &amp; Receipt</h3>
            </div>

            <div className="space-y-2 text-xs border-b border-zinc-100 pb-4">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Courier Partner</span>
                <span className="font-semibold text-[#0A0A0B]">{tracking.courierPartner}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">ETA Window</span>
                <span className="font-semibold text-[#0A0A0B]">{tracking.estimatedDelivery}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Payment Method</span>
                <span className="font-semibold text-[#0A0A0B]">
                  {tracking.paymentProvider.toUpperCase()} · {tracking.paymentState}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {tracking.items.map((item, i) => (
                <div key={i} className="flex justify-between gap-3 text-sm">
                  <span className="text-zinc-700">
                    {item.quantity}× {item.name} ({item.size})
                  </span>
                  <span className="font-mono-num font-medium text-[#0A0A0B] shrink-0">
                    {formatZAR(item.lineTotalZar)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-sm border-t border-zinc-200 pt-3">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono-num">{formatZAR(tracking.subtotalZar)}</span>
              </div>
              {tracking.discountZar > 0 && (
                <div className="flex justify-between text-[#008C45]">
                  <span>Discount</span>
                  <span className="font-mono-num">-{formatZAR(tracking.discountZar)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Shipping</span>
                <span className="font-mono-num">
                  {tracking.shippingZar === 0 ? 'Free' : formatZAR(tracking.shippingZar)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#0A0A0B] pt-2 border-t border-zinc-100">
                <span>Total (ZAR)</span>
                <span className="font-mono-num">{formatZAR(tracking.totalZar)}</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
