import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import type { CartItem, CustomerUser, Product, ScreenId } from '../types';
import { calculateKotiniPointsEarned, formatZAR } from '../utils/format';
import { ProductVisual } from '../components/ProductVisual';

interface CartScreenProps {
  cart: CartItem[];
  products: Product[];
  promoCode: string;
  promoDiscountZar: number;
  user: CustomerUser | null;
  authToken: string | null;
  onApplyPromoCode: (code: string, fixedDiscountZar?: number) => void;
  onUpdateQuantity: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({
  cart,
  products,
  promoCode,
  promoDiscountZar,
  user,
  authToken,
  onApplyPromoCode,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}) => {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  useEffect(() => {
    setPromoInput(promoCode);
  }, [promoCode]);

  const lineItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return {
        ...item,
        product,
        lineTotal: product.priceZar * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const discount =
    promoCode.toUpperCase() === 'KOTINI10'
      ? Math.round(subtotal * 0.1)
      : promoCode
      ? Math.min(subtotal, promoDiscountZar)
      : 0;
  const discountedSubtotal = subtotal - discount;
  const freeThreshold = 1000;
  const remainingForFree = Math.max(0, freeThreshold - discountedSubtotal);
  const shippingEstimate = discountedSubtotal === 0 ? 0 : discountedSubtotal >= freeThreshold ? 0 : 99;
  const total = discountedSubtotal + shippingEstimate;
  const progressPct = Math.min(100, Math.round((discountedSubtotal / freeThreshold) * 100));
  const pointsToEarn = calculateKotiniPointsEarned(total);

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      onApplyPromoCode('', 0);
      setPromoFeedback('Promo code cleared.');
      return;
    }

    setValidatingPromo(true);
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ code: normalized, subtotalZar: subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        onApplyPromoCode('', 0);
        setPromoFeedback(data.error || 'Code not recognized. Try KOTINI10 for 10% off.');
        return;
      }
      onApplyPromoCode(data.code, data.type === 'voucher' ? data.discountZar : 0);
      setPromoFeedback(data.message || `${data.code} applied.`);
    } catch {
      if (normalized === 'KOTINI10') {
        onApplyPromoCode('KOTINI10', 0);
        setPromoFeedback('KOTINI10 applied — 10% off your order.');
      } else {
        setPromoFeedback('Could not verify promo code right now.');
      }
    } finally {
      setValidatingPromo(false);
    }
  };

  if (lineItems.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-8 sm:p-14 text-center space-y-4 max-w-2xl mx-auto">
        <div className="w-14 h-14 mx-auto rounded-full bg-zinc-100 flex items-center justify-center text-[#0A0A0B]">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#0A0A0B]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-zinc-600 max-w-md mx-auto">
          Explore the NDWANGU 2.5 Kotini Lifestyle collection — hoodies, tracksuits, tees, headwear, and footwear delivered nationwide.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="min-h-[48px] px-6 py-3 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#008C45] transition-colors"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs text-zinc-500">NDWANGU 2.5 Bag · South African Rand</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A0A0B]">Shopping Cart</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="min-h-[44px] text-xs font-semibold text-[#008C45] hover:underline text-left sm:text-right"
        >
          Add More Pieces
        </button>
      </div>

      {/* Free Nationwide Delivery Progress */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-medium text-[#0A0A0B]">
            <Truck className="w-4 h-4 text-[#008C45] shrink-0" />
            <span>
              {remainingForFree === 0
                ? 'Unlocked: Free nationwide courier delivery across South Africa.'
                : `Add ${formatZAR(remainingForFree)} more for free nationwide courier delivery.`}
            </span>
          </div>
          <span className="font-mono-num text-xs text-zinc-500">{progressPct}%</span>
        </div>
        <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#008C45] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Itemized List */}
        <div className="lg:col-span-8 space-y-3">
          {lineItems.map((item) => (
            <div
              key={`${item.productId}-${item.size}`}
              className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center"
            >
              <div className="w-full sm:w-32 shrink-0 rounded-xl overflow-hidden border border-zinc-100">
                <ProductVisual product={item.product} />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs text-zinc-500">{item.product.category} · Size {item.size}</p>
                <h3 className="text-base font-semibold text-[#0A0A0B] truncate">{item.product.name}</h3>
                <p className="text-xs text-zinc-500">{item.product.colorway}</p>
                <p className="font-mono-num text-sm font-medium text-zinc-700 pt-1">
                  {formatZAR(item.product.priceZar)} each
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                <div className="inline-flex items-center border border-zinc-200 rounded-xl bg-zinc-50">
                  <button
                    type="button"
                    aria-label={`Decrease quantity for ${item.product.name}`}
                    onClick={() => onUpdateQuantity(item.productId, item.size, -1)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center font-semibold text-[#0A0A0B] hover:bg-zinc-200/60 rounded-l-xl"
                  >
                    −
                  </button>
                  <span className="font-mono-num w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Increase quantity for ${item.product.name}`}
                    onClick={() => onUpdateQuantity(item.productId, item.size, 1)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center font-semibold text-[#0A0A0B] hover:bg-zinc-200/60 rounded-r-xl"
                  >
                    +
                  </button>
                </div>

                <div className="text-right min-w-[82px]">
                  <div className="font-mono-num text-sm font-bold text-[#0A0A0B]">
                    {formatZAR(item.lineTotal)}
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.product.name}`}
                  onClick={() => onRemoveItem(item.productId, item.size)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-[#CD212A] hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Module */}
        <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
          <h2 className="font-display text-2xl font-bold text-[#0A0A0B]">Order Summary</h2>

          <form onSubmit={handlePromoSubmit} className="space-y-2">
            <label className="text-xs font-medium text-zinc-600 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>Promo Code (Try KOTINI10)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="KOTINI10"
                className="flex-1 min-h-[44px] px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm uppercase focus:outline-none focus:border-[#0A0A0B]"
              />
              <button
                type="submit"
                disabled={validatingPromo}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-[#008C45] transition-colors disabled:bg-zinc-400"
              >
                {validatingPromo ? '...' : 'Apply'}
              </button>
            </div>
            {promoFeedback && <p className="text-xs text-zinc-600">{promoFeedback}</p>}
          </form>

          <div className="space-y-2.5 text-sm border-t border-zinc-100 pt-4">
            <div className="flex justify-between">
              <span className="text-zinc-600">Subtotal</span>
              <span className="font-mono-num font-medium">{formatZAR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#008C45]">
                <span>Promo ({promoCode})</span>
                <span className="font-mono-num font-medium">-{formatZAR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-600">SA Courier Estimate</span>
              <span className="font-mono-num font-medium">
                {shippingEstimate === 0 ? 'Free' : formatZAR(shippingEstimate)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#0A0A0B] border-t border-zinc-200 pt-3">
              <span>Total (ZAR)</span>
              <span className="font-mono-num">{formatZAR(total)}</span>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50/70 border border-[#008C45]/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#008C45]">
              <Award className="w-4 h-4 shrink-0" />
              <span>Earn +{pointsToEarn} Kotini Points</span>
            </span>
            <span className="text-[11px] text-zinc-600">
              {user ? `Balance: ${user.kotiniPoints} pts` : 'Sign in to collect'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('checkout')}
            className="w-full min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#008C45] text-white text-sm font-semibold hover:bg-[#007338] transition-colors active:scale-[0.98]"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
};
