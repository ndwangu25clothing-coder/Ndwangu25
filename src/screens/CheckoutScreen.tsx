import React, { useState } from 'react';
import { Award, CreditCard, Lock, MapPin, ShieldCheck, Truck, UserPlus, Users } from 'lucide-react';
import type {
  CartItem,
  CustomerUser,
  DeliveryMethod,
  Order,
  PaymentGatewayStatus,
  PaymentProvider,
  Product,
  ScreenId,
  SouthAfricanProvince,
} from '../types';
import { DELIVERY_OPTIONS, SA_PROVINCES, calculateKotiniPointsEarned, formatZAR } from '../utils/format';
import type { ContactFormInput, extractDeliveryFromPerson } from '../utils/googleContacts';
import { GoogleContactsModal } from '../components/GoogleContactsModal';

interface CheckoutScreenProps {
  cart: CartItem[];
  products: Product[];
  promoCode: string;
  promoDiscountZar: number;
  user: CustomerUser | null;
  authToken: string | null;
  gateways: PaymentGatewayStatus[];
  googleToken: string | null;
  googleEmail: string | null;
  googleConnecting: boolean;
  googleAuthError: string | null;
  onConnectGoogle: () => Promise<void>;
  onDisconnectGoogle: () => Promise<void>;
  onGoogleTokenExpired: () => void;
  onOrderCreated: (order: Order, updatedUser?: CustomerUser) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({
  cart,
  products,
  promoCode,
  promoDiscountZar,
  user,
  authToken,
  gateways,
  googleToken,
  googleEmail,
  googleConnecting,
  googleAuthError,
  onConnectGoogle,
  onDisconnectGoogle,
  onGoogleTokenExpired,
  onOrderCreated,
  onNavigate,
}) => {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '+27 ');
  const [street, setStreet] = useState(user?.street || '');
  const [suburb, setSuburb] = useState(user?.suburb || '');
  const [city, setCity] = useState(user?.city || 'Johannesburg');
  const [province, setProvince] = useState<SouthAfricanProvince>(user?.province || 'Gauteng');
  const [postalCode, setPostalCode] = useState(user?.postalCode || '');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('courier_standard');
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>('payfast');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);
  const [contactsDraft, setContactsDraft] = useState<Partial<ContactFormInput> | null>(null);

  const lineItems = cart
    .map((c) => {
      const p = products.find((prod) => prod.id === c.productId);
      if (!p) return null;
      return { ...c, product: p, lineTotal: p.priceZar * c.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = lineItems.reduce((s, i) => s + i.lineTotal, 0);
  const discount =
    promoCode.toUpperCase() === 'KOTINI10'
      ? Math.round(subtotal * 0.1)
      : promoCode
      ? Math.min(subtotal, promoDiscountZar)
      : 0;
  const discountedSubtotal = subtotal - discount;

  const selectedDelivery = DELIVERY_OPTIONS.find((d) => d.id === deliveryMethod) || DELIVERY_OPTIONS[0];
  const shippingZar =
    selectedDelivery.freeThresholdZar !== null && discountedSubtotal >= selectedDelivery.freeThresholdZar
      ? 0
      : selectedDelivery.baseCostZar;
  const totalZar = discountedSubtotal + shippingZar;
  const kotiniPointsToEarn = calculateKotiniPointsEarned(totalZar);

  if (lineItems.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-4 max-w-xl mx-auto">
        <h1 className="font-display text-3xl font-bold text-[#0A0A0B]">Nothing to Checkout</h1>
        <p className="text-sm text-zinc-600">Add garments to your shopping bag before proceeding to South African checkout.</p>
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          items: cart,
          promoCode,
          deliveryMethod,
          paymentProvider,
          address: {
            fullName,
            email,
            phone,
            street,
            suburb,
            city,
            province,
            postalCode,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place your order. Please verify your delivery details.');
        setSubmitting(false);
        return;
      }
      onOrderCreated(data.order, data.user);
    } catch {
      setError('Network error while connecting to NDWANGU 2.5 checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs text-zinc-500">Nationwide Delivery · All 9 South African Provinces</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A0A0B]">Checkout</h1>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="min-h-[40px] text-xs font-semibold text-[#008C45] hover:underline text-left"
          >
            Have an account? Sign in to autofill
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-[#CD212A]/30 text-sm text-[#CD212A]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Delivery Address */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#008C45]" />
                <h2 className="font-display text-xl font-bold text-[#0A0A0B]">1. South African Delivery Address</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setContactsDraft(null);
                    setContactsModalOpen(true);
                  }}
                  className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-[#008C45]/40 bg-emerald-50/70 text-[#008C45] text-xs font-semibold hover:bg-emerald-100/80 transition-colors"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{googleToken ? 'Pick from Google Contacts' : 'Autofill via Google Contacts'}</span>
                </button>
                {fullName.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const parts = fullName.trim().split(/\s+/);
                      setContactsDraft({
                        givenName: parts[0] || '',
                        familyName: parts.slice(1).join(' '),
                        email,
                        phone,
                        streetAddress: [street, suburb].filter(Boolean).join(', '),
                        city,
                        region: province,
                        postalCode,
                      });
                      setContactsModalOpen(true);
                    }}
                    className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white text-zinc-700 text-xs font-semibold hover:border-[#0A0A0B]"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Save to Google Contacts</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700">Full Name *</label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Lerato Ndlovu"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700">Email Address *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="lerato@example.co.za"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700">Mobile Number (WhatsApp / Courier SMS) *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+27 82 555 0199"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700">Province *</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value as SouthAfricanProvince)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                >
                  {SA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-medium text-zinc-700">Street Address / Complex / Unit *</label>
                <input
                  required
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="28 Fox Street, Unit 4B"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-700">Suburb *</label>
                <input
                  required
                  type="text"
                  value={suburb}
                  onChange={(e) => setSuburb(e.target.value)}
                  placeholder="Braamfontein"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700">City *</label>
                  <input
                    required
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Johannesburg"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-700">Postal Code *</label>
                  <input
                    required
                    type="text"
                    maxLength={6}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="2001"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono-num focus:outline-none focus:border-[#0A0A0B]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Nationwide Courier */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#008C45]" />
              <h2 className="font-display text-xl font-bold text-[#0A0A0B]">2. Nationwide Delivery Method</h2>
            </div>

            <div className="space-y-2.5">
              {DELIVERY_OPTIONS.map((opt) => {
                const isFree = opt.freeThresholdZar !== null && discountedSubtotal >= opt.freeThresholdZar;
                const price = isFree ? 0 : opt.baseCostZar;
                const active = deliveryMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-start justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      active ? 'border-[#0A0A0B] bg-zinc-50' : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="deliveryMethod"
                        checked={active}
                        onChange={() => setDeliveryMethod(opt.id)}
                        className="mt-1 accent-[#008C45] w-4 h-4"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[#0A0A0B]">{opt.label}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{opt.eta} · {opt.detail}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-sm font-semibold text-[#0A0A0B] shrink-0">
                      {price === 0 ? 'Free' : formatZAR(price)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 3: Secure SA Payment Gateway */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-[#008C45]" />
                <h2 className="font-display text-xl font-bold text-[#0A0A0B]">3. Secure Payment Integration (ZAR)</h2>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                <Lock className="w-3.5 h-3.5" />
                <span>Server-Verified</span>
              </span>
            </div>

            <div className="space-y-2.5">
              {gateways.map((gw) => {
                const active = paymentProvider === gw.id;
                return (
                  <label
                    key={gw.id}
                    className={`flex items-start justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      active ? 'border-[#0A0A0B] bg-zinc-50' : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentProvider"
                        checked={active}
                        onChange={() => setPaymentProvider(gw.id)}
                        className="mt-1 accent-[#008C45] w-4 h-4"
                      />
                      <div>
                        <div className="text-sm font-semibold text-[#0A0A0B]">{gw.name}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{gw.methods}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-zinc-600 shrink-0">
                      {gw.configured ? 'Ready' : 'Prepared'}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Order Review */}
        <aside className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
          <h2 className="font-display text-2xl font-bold text-[#0A0A0B]">Order Review</h2>

          <div className="divide-y divide-zinc-100 max-h-72 overflow-y-auto pr-1">
            {lineItems.map((item) => (
              <div key={`${item.productId}-${item.size}`} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0A0A0B] truncate">{item.product.name}</p>
                  <p className="text-xs text-zinc-500">
                    Size {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-semibold text-[#0A0A0B] shrink-0">
                  {formatZAR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-zinc-200 pt-4">
            <div className="flex justify-between">
              <span className="text-zinc-600">Subtotal</span>
              <span className="font-mono-num">{formatZAR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#008C45]">
                <span>Promo ({promoCode})</span>
                <span className="font-mono-num">-{formatZAR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-600">Delivery ({province})</span>
              <span className="font-mono-num">{shippingZar === 0 ? 'Free' : formatZAR(shippingZar)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#0A0A0B] border-t border-zinc-200 pt-3">
              <span>Total Due (ZAR)</span>
              <span className="font-mono-num">{formatZAR(totalZar)}</span>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50/70 border border-[#008C45]/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#008C45]">
              <Award className="w-4 h-4 shrink-0" />
              <span>Earn +{kotiniPointsToEarn} Kotini Points</span>
            </span>
            {user && (
              <span className="font-mono-num text-[11px] text-zinc-600">
                New balance: {(user.kotiniPoints ?? 0) + kotiniPointsToEarn} pts
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] px-5 py-3.5 rounded-xl bg-[#008C45] text-white text-sm font-semibold hover:bg-[#007338] transition-colors disabled:bg-zinc-300 active:scale-[0.98]"
          >
            {submitting
              ? 'Preparing Order & Waybill...'
              : paymentProvider === 'cod'
              ? `Confirm COD Order · ${formatZAR(totalZar)}`
              : `Place Order & Prepare ${paymentProvider.toUpperCase()} · ${formatZAR(totalZar)}`}
          </button>

          <p className="text-xs text-zinc-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#008C45] shrink-0" />
            <span>Prices and stock are verified server-side before generating your tracking waybill.</span>
          </p>
        </aside>
      </div>

      <GoogleContactsModal
        isOpen={contactsModalOpen}
        onClose={() => {
          setContactsModalOpen(false);
          setContactsDraft(null);
        }}
        accessToken={googleToken}
        connectedEmail={googleEmail}
        onConnectGoogle={onConnectGoogle}
        onDisconnectGoogle={onDisconnectGoogle}
        onTokenExpired={onGoogleTokenExpired}
        isConnecting={googleConnecting}
        authError={googleAuthError}
        selectLabel="Use for Delivery"
        initialDraft={contactsDraft}
        onSelectPerson={(details: ReturnType<typeof extractDeliveryFromPerson>) => {
          if (details.fullName) setFullName(details.fullName);
          if (details.email) setEmail(details.email);
          if (details.phone) setPhone(details.phone);
          if (details.street) setStreet(details.street);
          if (details.suburb) setSuburb(details.suburb);
          if (details.city) setCity(details.city);
          if (details.province) setProvince(details.province);
          if (details.postalCode) setPostalCode(details.postalCode);
        }}
      />
    </form>
  );
};
