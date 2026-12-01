import React, { useState } from 'react';
import { ArrowRight, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import type { Category, Product, ScreenId } from '../types';
import {
  BRAND_THEME_BACKGROUND,
  BUSINESS_INFO,
  CATEGORIES,
  CULTURE_SHOWCASE_IMAGE,
  MASTER_CATALOG_IMAGE,
  STOREFRONT_HERO_IMAGE,
  STORE_FLOORPLAN_IMAGE,
} from '../utils/format';
import { BrandMark, TricoloreBar } from '../components/BrandMark';
import { ProductCard } from '../components/ProductCard';

interface HomeScreenProps {
  products: Product[];
  wishlist: string[];
  onNavigate: (screen: ScreenId) => void;
  onSelectCategory: (category: Category) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const CATEGORY_DESCRIPTORS: Record<Exclude<Category, 'All'>, string> = {
  'T-Shirts': 'From R 299 · Core & Polos',
  Hoodies: 'R 499 · Fleece & Crest',
  Tracksuits: 'From R 700 · Full Sets',
  Caps: 'R 249 · 5 & 6 Panel',
  'Bucket Hats': 'From R 180 · Kotini Twill',
  Shoes: 'R 1,290 · Platform Sneakers',
  Accessories: 'R 450 · Bags & Socks',
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  products,
  wishlist,
  onNavigate,
  onSelectCategory,
  onSelectProduct,
  onQuickAdd,
  onToggleWishlist,
}) => {
  const [heroError, setHeroError] = useState(false);

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 3);
  const newArrivalIds = new Set(newArrivals.map((p) => p.id));
  const bestSellers = [
    ...products.filter((p) => p.isBestSeller && !newArrivalIds.has(p.id)),
    ...products.filter((p) => p.isBestSeller && newArrivalIds.has(p.id)),
  ].slice(0, 3);
  const shopCategories = CATEGORIES.filter((c): c is Exclude<Category, 'All'> => c !== 'All');

  return (
    <div className="space-y-12 sm:space-y-16 pb-8">
      {/* Section 1: Promotional Fashion Banner + Official NDWANGU 2.5 Brand Logo */}
      <section className="bg-[#0A0A0B] text-white rounded-2xl overflow-hidden border border-zinc-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div
            className="lg:col-span-5 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8 bg-cover bg-center"
            style={{
              backgroundImage: `linear-gradient(155deg, rgba(10,10,11,0.74) 0%, rgba(10,10,11,0.88) 100%), url('${BRAND_THEME_BACKGROUND}')`,
            }}
          >
            <div className="space-y-5">
              <BrandMark variant="light" size="lg" />
              <TricoloreBar className="h-1 w-24" />
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-[0.16em] uppercase text-zinc-300">
                  Built From The Hustle · Designed For The Lifestyle
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.02] text-balance">
                  Quality Business &amp; Street Clothing For Every Occasion.
                </h1>
                <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-md">
                  Official NDWANGU 2.5 – Kotini Lifestyle store founded by {BUSINESS_INFO.founder}. Shop T-shirts, hoodies, tracksuits, caps, bucket hats, platform sneakers, and accessories in ZAR.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('All');
                    onNavigate('shop');
                  }}
                  className="min-h-[48px] px-6 py-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#008C45] text-white text-sm font-semibold whitespace-nowrap transition-colors hover:bg-[#007338] active:scale-[0.98]"
                >
                  <span>Shop Full Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('Shoes');
                    onNavigate('shop');
                  }}
                  className="min-h-[48px] px-5 py-3 inline-flex items-center justify-center rounded-xl border border-white/25 text-white text-sm font-semibold whitespace-nowrap transition-colors hover:bg-white hover:text-[#0A0A0B]"
                >
                  Shop Sneakers
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 pt-1">
                <span>{BUSINESS_INFO.address}</span>
                <span aria-hidden="true">·</span>
                <span>WhatsApp {BUSINESS_INFO.whatsapp}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[500px] bg-black">
            {!heroError ? (
              <img
                src={STOREFRONT_HERO_IMAGE}
                alt="NDWANGU 2.5 Flagship Storefront — Clothing, Shoes, Accessories, Lifestyle"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full lg:h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#0A0A0B] text-center">
                <BrandMark variant="light" size="lg" />
                <p className="mt-4 text-sm text-zinc-400">NDWANGU 2.5 — More Than Fashion</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-200">
              <span>NDWANGU 2.5 Flagship Concept · Black, White, Green &amp; Red</span>
              <span className="font-mono-num">Free SA Delivery Over R 1,000</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Clothing Categories */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-zinc-500">Browse By Department</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
              Clothing &amp; Footwear Categories
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onNavigate('shop');
            }}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0A0B] hover:text-[#008C45] whitespace-nowrap"
          >
            <span>View All {products.length} Pieces</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {shopCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                onSelectCategory(cat);
                onNavigate('shop');
              }}
              className="group min-h-[84px] p-4 flex flex-col items-start justify-between text-left bg-white border border-zinc-200 rounded-xl transition-all hover:border-[#0A0A0B] hover:-translate-y-0.5"
            >
              <TricoloreBar className="h-0.5 w-8 transition-all group-hover:w-12" />
              <div className="mt-3">
                <div className="text-sm font-semibold text-[#0A0A0B] group-hover:text-[#008C45] transition-colors">
                  {cat}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  {CATEGORY_DESCRIPTORS[cat]}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: New Arrivals */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#008C45]">Just Landed · Season 2.5</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
              New Arrivals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onNavigate('shop');
            }}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0A0B] hover:text-[#008C45] whitespace-nowrap"
          >
            <span>Shop New Drop</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {newArrivals.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              onSelectProduct={onSelectProduct}
              onQuickAdd={onQuickAdd}
              onToggleWishlist={onToggleWishlist}
            />
          ))}
        </div>
      </section>

      {/* Section 4: Best Sellers */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#CD212A]">Most Requested Across SA</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
              Best Sellers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onNavigate('shop');
            }}
            className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A0A0B] hover:text-[#CD212A] whitespace-nowrap"
          >
            <span>Explore All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {bestSellers.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              onSelectProduct={onSelectProduct}
              onQuickAdd={onQuickAdd}
              onToggleWishlist={onToggleWishlist}
            />
          ))}
        </div>
      </section>

      {/* Section 5: Brand Lookbook & Flagship Store Architecture */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-medium text-zinc-500">Brand World · Culture × Style × Forever</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0B]">
            NDWANGU 2.5 Flagship &amp; Full Catalog Showcase
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-[#0A0A0B] text-white rounded-2xl overflow-hidden border border-zinc-800 flex flex-col">
            <img
              src={MASTER_CATALOG_IMAGE}
              alt="NDWANGU 2.5 Kotini Lifestyle Complete Price & Product Sheet"
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="p-4 space-y-1">
              <p className="text-sm font-semibold">Kotini Lifestyle Master Drop</p>
              <p className="text-xs text-zinc-400">
                T-shirts R299 · Hoodies R499 · Tracksuits R700 · Hats &amp; Caps from R120–R249.
              </p>
            </div>
          </div>

          <div className="bg-[#0A0A0B] text-white rounded-2xl overflow-hidden border border-zinc-800 flex flex-col">
            <img
              src={CULTURE_SHOWCASE_IMAGE}
              alt="NDWANGU 2.5 Culture Style Forever Polos, Tracksuit, Packaging and Labels"
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="p-4 space-y-1">
              <p className="text-sm font-semibold">More Than Clothing — It&apos;s A Lifestyle</p>
              <p className="text-xs text-zinc-400">
                Custom woven neck labels, branded hang tags, gift boxes, and signature Italian tricolore trim.
              </p>
            </div>
          </div>

          <div className="bg-[#0A0A0B] text-white rounded-2xl overflow-hidden border border-zinc-800 flex flex-col">
            <img
              src={STORE_FLOORPLAN_IMAGE}
              alt="NDWANGU 2.5 Retail Store Concept Interior and 3D Floor Plan"
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="p-4 space-y-1">
              <p className="text-sm font-semibold">NDWANGU 2.5 Retail Concept</p>
              <p className="text-xs text-zinc-400">
                Black, red, white &amp; green flagship interior, shoe display wall, and fitting suites.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Nationwide SA Delivery, Payment & Direct Store Contact Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white border border-zinc-200 rounded-2xl p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 text-[#008C45]">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#0A0A0B]">Nationwide SA Courier</h3>
            <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
              The Courier Guy &amp; Pargo locker delivery across all 9 provinces. Free over R 1,000.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 text-[#0A0A0B]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#0A0A0B]">Secure ZAR Payments</h3>
            <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
              Prepared for PayFast, Ozow Instant EFT, Yoco Card Checkout, and SA Metro COD.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 text-[#CD212A]">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#0A0A0B]">Duduza Flagship &amp; WhatsApp</h3>
            <p className="text-xs text-zinc-600 mt-1 leading-relaxed flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{BUSINESS_INFO.address} · WhatsApp {BUSINESS_INFO.whatsapp}</span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
