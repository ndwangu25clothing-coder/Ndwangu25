import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Flame, Ruler, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import type { CustomerUser, Product, ScreenId } from '../types';
import { formatZAR } from '../utils/format';
import { ProductVisual } from '../components/ProductVisual';
import { ZoomableProductImage } from '../components/ZoomableProductImage';
import { TricoloreBar } from '../components/BrandMark';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductReviews } from '../components/ProductReviews';
import { WishlistButton } from '../components/WishlistButton';

interface ProductDetailScreenProps {
  product: Product | null;
  allProducts: Product[];
  isWishlisted: boolean;
  user: CustomerUser | null;
  authToken: string | null;
  onBackToShop: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: string, quantity: number, color?: string) => void;
  onBuyNow: (product: Product, size: string, quantity: number, color?: string) => void;
  onToggleWishlist: (productId: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  allProducts,
  isWishlisted,
  user,
  authToken,
  onBackToShop,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
}) => {
  const [liveProduct, setLiveProduct] = useState<Product | null>(product);
  const [selectedSize, setSelectedSize] = useState<string>(product?.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState<string>(product?.colorOptions?.[0] || '');
  const [activeImageUrl, setActiveImageUrl] = useState<string | undefined>(product?.imageUrl);
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [reviewStats, setReviewStats] = useState<{ averageRating: number; totalReviews: number } | null>(null);

  useEffect(() => {
    setLiveProduct(product);
    if (product) {
      setSelectedSize(product.sizes[0] || 'M');
      setSelectedColor(product.colorOptions?.[0] || '');
      setActiveImageUrl(product.imageUrl);
      setQuantity(1);
      setJustAdded(false);
      setReviewStats(null);
    }
  }, [product?.id]);

  // Keep synced if parent catalog refreshes
  useEffect(() => {
    if (product) {
      setLiveProduct(product);
    }
  }, [product]);

  // Real-time stock polling and window focus refresh
  useEffect(() => {
    if (!product?.id) return;
    let cancelled = false;

    const refreshLiveStock = async () => {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(product.id)}`, {
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data.product && !cancelled) {
          setLiveProduct(data.product);
          setQuantity((q) => {
            if (data.product.stock <= 0) return 1;
            return Math.min(q, data.product.stock);
          });
        }
      } catch {
        // Keep current product state if transient network issue occurs
      }
    };

    refreshLiveStock();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshLiveStock();
      }
    }, 15000);

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshLiveStock();
      }
    };

    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
    };
  }, [product?.id]);

  const currentProduct = liveProduct || product;

  if (!currentProduct) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-4">
        <p className="text-base font-semibold text-[#0A0A0B]">Select a piece from the Kotini catalog.</p>
        <button
          type="button"
          onClick={onBackToShop}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold"
        >
          Browse Shop
        </button>
      </div>
    );
  }

  const galleryImages =
    currentProduct.galleryUrls && currentProduct.galleryUrls.length > 0
      ? currentProduct.galleryUrls
      : currentProduct.imageUrl
      ? [currentProduct.imageUrl]
      : [];

  const sameCategoryMatches = allProducts
    .filter((p) => p.id !== currentProduct.id && p.category === currentProduct.category)
    .sort((a, b) => {
      const aStock = a.stock > 0 ? 0 : 1;
      const bStock = b.stock > 0 ? 0 : 1;
      if (aStock !== bStock) return aStock - bStock;
      const aScore = (a.isBestSeller ? 2 : 0) + (a.isNewArrival ? 1 : 0);
      const bScore = (b.isBestSeller ? 2 : 0) + (b.isNewArrival ? 1 : 0);
      if (aScore !== bScore) return bScore - aScore;
      return Math.abs(a.priceZar - currentProduct.priceZar) - Math.abs(b.priceZar - currentProduct.priceZar);
    })
    .slice(0, 4);

  const hasSameCategoryMatches = sameCategoryMatches.length > 0;

  const fallbackCategories: Record<string, string[]> = {
    Hoodies: ['Tracksuits', 'T-Shirts'],
    Accessories: ['Caps', 'Bucket Hats'],
  };

  const youMightAlsoLike = hasSameCategoryMatches
    ? sameCategoryMatches
    : allProducts
        .filter((p) => {
          if (p.id === currentProduct.id) return false;
          const preferred = fallbackCategories[currentProduct.category];
          return preferred ? preferred.includes(p.category) : p.isBestSeller;
        })
        .sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller))
        .slice(0, 3);

  const liveStock = currentProduct.stock;
  const outOfStock = liveStock <= 0;
  const isCriticalStock = liveStock > 0 && liveStock <= 5;
  const isLowStock = liveStock > 5 && liveStock <= 12;

  const handleAdd = () => {
    onAddToCart(currentProduct, selectedSize, quantity, selectedColor || undefined);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="space-y-12 pb-10">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToShop}
          className="min-h-[44px] px-3 -ml-3 inline-flex items-center gap-2 text-sm font-semibold text-zinc-700 hover:text-[#0A0A0B]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {currentProduct.category}</span>
        </button>
        <span className="font-mono-num text-xs text-zinc-500">SKU {currentProduct.sku}</span>
      </div>

      {/* Contiguous PDP: Gallery Left, Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-20 space-y-4">
          <ZoomableProductImage product={currentProduct} overrideImageUrl={activeImageUrl} />

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {galleryImages.map((url, idx) => {
                const active = (activeImageUrl || currentProduct.imageUrl) === url;
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImageUrl(url)}
                    className={`w-24 h-18 rounded-xl overflow-hidden border-2 shrink-0 bg-[#0B0B0D] transition-colors ${
                      active ? 'border-[#008C45]' : 'border-zinc-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${currentProduct.name} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 text-xs text-zinc-600">
            <div className="bg-white border border-zinc-200 rounded-xl p-3">
              <div className="font-semibold text-[#0A0A0B]">Gauteng</div>
              <div className="mt-0.5">1–2 Business Days</div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-3">
              <div className="font-semibold text-[#0A0A0B]">Cape Town &amp; KZN</div>
              <div className="mt-0.5">2–3 Business Days</div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-3">
              <div className="font-semibold text-[#0A0A0B]">All Other Provinces</div>
              <div className="mt-0.5">3–4 Business Days</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`text-xs font-medium ${
                  outOfStock || isCriticalStock
                    ? 'text-[#CD212A] font-semibold'
                    : isLowStock
                    ? 'text-amber-700 font-semibold'
                    : 'text-zinc-500'
                }`}
              >
                {currentProduct.category} ·{' '}
                {outOfStock
                  ? 'Sold Out'
                  : isCriticalStock
                  ? `Only ${liveStock} left in stock!`
                  : isLowStock
                  ? `Only ${liveStock} left in stock`
                  : `${liveStock} in stock`}
              </span>
              <TricoloreBar className="h-1 w-12" />
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A0A0B]">
              {currentProduct.name}
            </h1>

            <div className="flex flex-wrap items-baseline justify-between gap-3 pt-1">
              <div className="flex items-baseline gap-3">
                <span className="font-mono-num text-2xl font-bold text-[#0A0A0B]">
                  {formatZAR(currentProduct.priceZar)}
                </span>
                {currentProduct.compareAtZar && currentProduct.compareAtZar > currentProduct.priceZar && (
                  <span className="font-mono-num text-sm text-zinc-400 line-through">
                    {formatZAR(currentProduct.compareAtZar)}
                  </span>
                )}
                <span className="text-xs text-zinc-500">VAT included</span>
              </div>

              {reviewStats && reviewStats.totalReviews > 0 && (
                <a
                  href="#reviews-heading"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-[#0A0A0B]"
                >
                  <Star className="w-3.5 h-3.5 fill-[#008C45] text-[#008C45]" />
                  <span className="font-mono-num font-semibold text-[#0A0A0B]">
                    {reviewStats.averageRating.toFixed(1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {reviewStats.totalReviews} {reviewStats.totalReviews === 1 ? 'Review' : 'Reviews'}
                  </span>
                </a>
              )}
            </div>
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">{currentProduct.description}</p>

          <div className="space-y-1 text-xs border-y border-zinc-100 py-3.5">
            <div className="flex justify-between gap-4">
              <span className="text-zinc-500">Colorway</span>
              <span className="font-medium text-[#0A0A0B]">{selectedColor || currentProduct.colorway}</span>
            </div>
            <div className="flex justify-between gap-4 pt-1.5">
              <span className="text-zinc-500">Material</span>
              <span className="font-medium text-[#0A0A0B] text-right">{currentProduct.fabric}</span>
            </div>
          </div>

          {/* Color Selector */}
          {currentProduct.colorOptions && currentProduct.colorOptions.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#0A0A0B]">Select Colorway</span>
              <div className="flex flex-wrap gap-2">
                {currentProduct.colorOptions.map((col) => {
                  const active = selectedColor === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSelectedColor(col)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#008C45] text-white'
                          : 'bg-zinc-50 border border-zinc-200 text-[#0A0A0B] hover:border-[#0A0A0B]'
                      }`}
                    >
                      {col}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0A0A0B]">Select Size</span>
              <button
                type="button"
                onClick={() => setShowSizeGuide(true)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A0A0B] hover:border-[#008C45] hover:text-[#008C45] transition-colors"
              >
                <Ruler className="w-3.5 h-3.5 text-[#008C45]" />
                <span>Size Guide</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {currentProduct.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-h-[44px] min-w-[52px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0A0A0B] text-white'
                        : 'bg-zinc-50 border border-zinc-200 text-[#0A0A0B] hover:border-[#0A0A0B]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-Time Stock Availability & Urgency */}
          <div
            aria-live="polite"
            className={`rounded-xl border p-3.5 space-y-2 ${
              outOfStock
                ? 'border-[#CD212A]/30 bg-red-50/70'
                : isCriticalStock
                ? 'border-[#CD212A]/35 bg-red-50/60'
                : isLowStock
                ? 'border-amber-300/80 bg-amber-50/60'
                : 'border-emerald-600/20 bg-emerald-50/50'
            }`}
          >
            {outOfStock ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#CD212A]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Sold out — restock updates automatically when inventory arrives.</span>
              </div>
            ) : isCriticalStock ? (
              <>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#CD212A]">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span className="font-mono-num">
                      Only {liveStock} left in stock!
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-[#CD212A]">
                    High demand — order soon
                  </span>
                </div>
                <div className="h-1.5 w-full bg-red-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#CD212A] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(12, liveStock * 15))}%` }}
                  />
                </div>
              </>
            ) : isLowStock ? (
              <>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-amber-800">
                    <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />
                    <span className="font-mono-num">
                      Only {liveStock} left in stock — selling fast
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-amber-700">Limited drop</span>
                </div>
                <div className="h-1.5 w-full bg-amber-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, liveStock * 7)}%` }}
                  />
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[#008C45]">
                  <span className="w-2 h-2 rounded-full bg-[#008C45] shrink-0" />
                  <span className="font-mono-num">In stock ({liveStock} ready to ship)</span>
                </span>
                <span className="text-[11px] text-zinc-600">Dispatches in 24h</span>
              </div>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-zinc-200 rounded-xl bg-zinc-50">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={outOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-base font-semibold text-[#0A0A0B] hover:bg-zinc-200/60 disabled:opacity-40 rounded-l-xl"
                >
                  −
                </button>
                <span className="font-mono-num w-10 text-center text-sm font-semibold">{outOfStock ? 0 : quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={outOfStock || quantity >= liveStock}
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, liveStock), q + 1))}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-base font-semibold text-[#0A0A0B] hover:bg-zinc-200/60 disabled:opacity-40 rounded-r-xl"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="flex-1 min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#008C45] text-white text-sm font-semibold transition-colors hover:bg-[#007338] disabled:bg-zinc-200 disabled:text-zinc-500 active:scale-[0.98]"
              >
                {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                <span>{outOfStock ? 'Out of Stock' : justAdded ? 'Added to Bag' : 'Add to Bag'}</span>
              </button>

              <WishlistButton
                isWishlisted={isWishlisted}
                productName={currentProduct.name}
                variant="detail"
                onToggle={() => onToggleWishlist(currentProduct.id)}
              />
            </div>

            {!outOfStock && quantity >= liveStock && (
              <p className="text-[11px] font-medium text-[#CD212A]">
                Maximum available stock ({liveStock}) selected.
              </p>
            )}

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(currentProduct, selectedSize, quantity, selectedColor || undefined)}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold transition-colors hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-500"
            >
              Buy Now — Express ZAR Checkout
            </button>
          </div>

          <div className="space-y-2 pt-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#008C45] shrink-0" />
              <span>Free courier delivery nationwide on orders over R 1,000.</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0A0A0B] shrink-0" />
              <span>14-day South African size exchange guarantee.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews & Ratings */}
      <ProductReviews
        productId={currentProduct.id}
        availableSizes={currentProduct.sizes}
        user={user}
        authToken={authToken}
        onStatsChange={setReviewStats}
      />

      {/* You Might Also Like — Same-Category Recommendations */}
      {youMightAlsoLike.length > 0 && (
        <section className="space-y-4 pt-6 border-t border-zinc-200" aria-labelledby="you-might-like-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-zinc-500">
                {hasSameCategoryMatches
                  ? `More in ${currentProduct.category} · Matched by style & price`
                  : `Styled with ${currentProduct.category} · Kotini Pairing`}
              </p>
              <h2 id="you-might-like-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
                You might also like
              </h2>
            </div>

            <button
              type="button"
              onClick={onBackToShop}
              className="min-h-[40px] text-xs font-semibold text-[#008C45] hover:underline self-start sm:self-auto"
            >
              Browse All {currentProduct.category}
            </button>
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              youMightAlsoLike.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
            } gap-5`}
          >
            {youMightAlsoLike.map((item) => (
              <div
                key={item.id}
                className="group bg-white border border-zinc-200 rounded-2xl overflow-hidden hover:border-[#0A0A0B] transition-colors flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="text-left flex-1 flex flex-col"
                >
                  <ProductVisual product={item} />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2 w-full">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs text-zinc-500">
                        {item.category} · {item.stock <= 0 ? 'Sold Out' : item.stock <= 5 ? `Only ${item.stock} left` : 'In Stock'}
                      </p>
                      <p className="text-sm font-semibold text-[#0A0A0B] line-clamp-1 group-hover:text-[#008C45] transition-colors">
                        {item.name}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="font-mono-num text-sm font-bold text-[#0A0A0B]">
                        {formatZAR(item.priceZar)}
                      </span>
                      {item.compareAtZar && item.compareAtZar > item.priceZar && (
                        <span className="font-mono-num text-xs text-zinc-400 line-through">
                          {formatZAR(item.compareAtZar)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal
        open={showSizeGuide}
        initialCategory={currentProduct.category}
        selectedSize={selectedSize}
        availableSizes={currentProduct.sizes}
        onSelectSize={(size) => setSelectedSize(size)}
        onClose={() => setShowSizeGuide(false)}
      />
    </div>
  );
};
