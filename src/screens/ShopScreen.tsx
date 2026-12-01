import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Clock, Palette, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Product } from '../types';
import { CATEGORIES, formatZAR } from '../utils/format';
import { ProductCard } from '../components/ProductCard';
import { CompareProductsModal } from '../components/CompareProductsModal';

interface ShopScreenProps {
  products: Product[];
  selectedCategory: Category;
  wishlist: string[];
  onSelectCategory: (category: Category) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'new';

const RECENT_SEARCHES_KEY = 'ndwangu_recent_searches';
const MAX_RECENT_SEARCHES = 5;

function loadRecentSearches(): string[] {
  try {
    const raw = window.sessionStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim())
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

function persistRecentSearches(terms: string[]): void {
  try {
    window.sessionStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(terms));
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

const COLOR_FAMILIES = ['Black', 'White', 'Green', 'Red', 'Grey', 'Navy', 'Tan', 'Cream'] as const;

function productMatchesColor(product: Product, color: string): boolean {
  if (color === 'All') return true;
  const target = color.toLowerCase();
  if (product.colorOptions?.some((opt) => opt.toLowerCase().includes(target))) {
    return true;
  }
  return product.colorway.toLowerCase().includes(target);
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  products,
  selectedCategory,
  wishlist,
  onSelectCategory,
  onSelectProduct,
  onQuickAdd,
  onToggleWishlist,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [compareLimitNotice, setCompareLimitNotice] = useState<string | null>(null);
  const compareTrayRef = useRef<HTMLDivElement | null>(null);

  const availableColors = useMemo(() => {
    return COLOR_FAMILIES.filter((color) => products.some((p) => productMatchesColor(p, color)));
  }, [products]);

  const comparedProducts = useMemo(() => {
    return compareIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [compareIds, products]);

  useEffect(() => {
    if (!compareLimitNotice) return;
    const timer = window.setTimeout(() => setCompareLimitNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [compareLimitNotice]);

  const handleToggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          setCompareLimitNotice(null);
          return prev.filter((id) => id !== productId);
        }
        if (prev.length >= 3) {
          setCompareLimitNotice(
            'You can compare up to 3 products at once. Remove one item to add another.'
          );
          return prev;
        }
        setCompareLimitNotice(null);
        return [...prev, productId];
      });
    },
    []
  );

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareLimitNotice(null);
    setIsCompareOpen(false);
  }, []);

  const saveSearchTerm = useCallback((rawTerm: string) => {
    const cleaned = rawTerm.trim().slice(0, 60);
    if (cleaned.length < 2) return;
    setRecentSearches((prev) => {
      const deduped = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      const next = [cleaned, ...deduped].slice(0, MAX_RECENT_SEARCHES);
      persistRecentSearches(next);
      return next;
    });
  }, []);

  const removeSearchTerm = (termToRemove: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item.toLowerCase() !== termToRemove.toLowerCase());
      persistRecentSearches(next);
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      window.sessionStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage access errors
    }
  };

  // Capture keyword automatically after user pauses typing for 900ms
  useEffect(() => {
    const cleaned = searchQuery.trim();
    if (cleaned.length < 2) return;
    const timer = window.setTimeout(() => {
      saveSearchTerm(cleaned);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [searchQuery, saveSearchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveSearchTerm(searchQuery);
  };

  const handleProductOpen = (product: Product) => {
    saveSearchTerm(searchQuery);
    onSelectProduct(product);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedColor !== 'All' && !productMatchesColor(p, selectedColor)) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.colorway.toLowerCase().includes(q) ||
        (p.colorOptions?.some((opt) => opt.toLowerCase().includes(q)) ?? false) ||
        p.sku.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.priceZar - b.priceZar);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.priceZar - a.priceZar);
    if (sortBy === 'new') {
      return [...list].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }
    return list;
  }, [products, selectedCategory, selectedColor, searchQuery, sortBy, inStockOnly]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <p className="text-xs font-medium text-zinc-500">NDWANGU 2.5 Catalog · South African Rand (ZAR)</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A0A0B]">
            {selectedCategory === 'All' ? 'All Kotini Streetwear' : selectedCategory}
          </h1>
        </div>
        <p className="font-mono-num text-xs text-zinc-500">
          Showing {filteredProducts.length} of {products.length} pieces
        </p>
      </div>

      {/* Category Filter Tabs — horizontally scrollable on iPhone/Android */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#0A0A0B] text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400 hover:text-[#0A0A0B]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Search, Color & Sort Controls */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hoodies, tracksuits, caps, bucket hats, shoes..."
              aria-label="Search NDWANGU 2.5 catalog"
              className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-white border border-zinc-200 rounded-xl text-sm text-[#0A0A0B] placeholder:text-zinc-400 focus:outline-none focus:border-[#0A0A0B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-zinc-500 hover:text-[#0A0A0B]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex items-center">
              <Palette className="w-3.5 h-3.5 text-[#008C45] absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by color"
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className={`min-h-[44px] pl-8 pr-4 py-2 bg-white border rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0A0A0B] ${
                  selectedColor !== 'All'
                    ? 'border-[#008C45] text-[#008C45]'
                    : 'border-zinc-200 text-[#0A0A0B]'
                }`}
              >
                <option value="All">Color: All</option>
                {availableColors.map((color) => (
                  <option key={color} value={color}>
                    Color: {color}
                  </option>
                ))}
              </select>
            </div>

            <label className="min-h-[44px] px-3.5 inline-flex items-center gap-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium text-zinc-700 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#008C45] w-4 h-4"
              />
              <span>In Stock Only</span>
            </label>

            <div className="relative flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[44px] pl-8 pr-4 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-semibold text-[#0A0A0B] focus:outline-none focus:border-[#0A0A0B]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="new">Sort: New Arrivals</option>
                <option value="price_asc">Price: Low to High (ZAR)</option>
                <option value="price_desc">Price: High to Low (ZAR)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Recent Searches (Last 5 stored in sessionStorage) */}
        {recentSearches.length > 0 && (
          <div
            aria-label="Recent searches"
            className="flex flex-wrap items-center gap-2 pt-0.5"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 mr-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Recent:</span>
            </span>

            {recentSearches.map((term) => {
              const isActive = searchQuery.trim().toLowerCase() === term.toLowerCase();
              return (
                <div
                  key={term}
                  className={`inline-flex items-center rounded-lg border transition-colors ${
                    isActive
                      ? 'border-[#008C45] bg-emerald-50/70 text-[#008C45]'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery(term);
                      saveSearchTerm(term);
                    }}
                    className="min-h-[38px] pl-3 pr-1.5 py-1.5 text-xs font-medium hover:text-[#0A0A0B]"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSearchTerm(term)}
                    aria-label={`Remove ${term} from recent searches`}
                    className="min-h-[38px] min-w-[32px] pr-2 flex items-center justify-center text-zinc-400 hover:text-[#CD212A]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={clearRecentSearches}
              className="min-h-[38px] px-2 text-xs font-medium text-zinc-500 hover:text-[#CD212A] transition-colors"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Compare Queue Tray */}
      {(comparedProducts.length > 0 || compareLimitNotice) && (
        <div
          ref={compareTrayRef}
          aria-label="Product comparison queue"
          className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A0A0B]">
                <ArrowLeftRight className="w-4 h-4 text-[#008C45]" />
                <span>Compare Products ({comparedProducts.length} of 3 selected)</span>
              </div>
              <p className="text-xs text-zinc-500">
                {comparedProducts.length < 2
                  ? 'Select at least 1 more item from the catalog to compare side-by-side.'
                  : 'Ready to compare prices, available colors, fabric, and fit details.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClearCompare}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:border-[#CD212A] hover:text-[#CD212A] transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={comparedProducts.length < 2}
                onClick={() => setIsCompareOpen(true)}
                className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl bg-[#0A0A0B] hover:bg-[#008C45] text-white text-xs font-semibold whitespace-nowrap transition-colors disabled:bg-zinc-200 disabled:text-zinc-500"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>
                  {comparedProducts.length < 2
                    ? `Compare (${comparedProducts.length}/3)`
                    : `Compare Now (${comparedProducts.length}/3)`}
                </span>
              </button>
            </div>
          </div>

          {compareLimitNotice && (
            <p role="status" className="text-xs font-medium text-[#CD212A]">
              {compareLimitNotice}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[0, 1, 2].map((slotIdx) => {
              const item = comparedProducts[slotIdx];
              if (!item) {
                return (
                  <div
                    key={`empty-slot-${slotIdx}`}
                    className="min-h-[56px] px-3.5 py-2 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/70 flex items-center text-xs text-zinc-400"
                  >
                    Slot {slotIdx + 1} · Tap Compare on any item
                  </div>
                );
              }
              return (
                <div
                  key={item.id}
                  className="min-h-[56px] px-3 py-2 rounded-xl border border-zinc-200 bg-zinc-50/60 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0A0A0B] truncate">{item.name}</p>
                    <p className="font-mono-num text-[11px] text-zinc-500 truncate">
                      {formatZAR(item.priceZar)} · {item.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCompare(item.id)}
                    aria-label={`Remove ${item.name} from compare`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-[#CD212A] hover:bg-white transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-[#0A0A0B]">No garments match your filter.</p>
          <p className="text-sm text-zinc-500">Reset your search or switch to another Kotini category.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedColor('All');
              setInStockOnly(false);
              onSelectCategory('All');
            }}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              isCompared={compareIds.includes(product.id)}
              compareAtLimit={compareIds.length >= 3}
              onSelectProduct={handleProductOpen}
              onQuickAdd={onQuickAdd}
              onToggleWishlist={onToggleWishlist}
              onToggleCompare={handleToggleCompare}
            />
          ))}
        </div>
      )}

      {/* Floating Compare Action (bottom-left, aligned opposite WhatsApp button) */}
      {comparedProducts.length > 0 && (
        <button
          type="button"
          onClick={() => {
            if (comparedProducts.length >= 2) {
              setIsCompareOpen(true);
            } else {
              compareTrayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }}
          className="fixed bottom-[72px] left-4 md:bottom-6 md:left-6 z-40 min-h-[48px] px-4 py-2.5 inline-flex items-center gap-2 rounded-2xl bg-[#0A0A0B] hover:bg-[#008C45] text-white text-xs font-bold tracking-wide shadow-lg shadow-black/25 border border-white/15 transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008C45]"
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0 text-[#008C45]" />
          <span className="whitespace-nowrap">
            {comparedProducts.length >= 2
              ? `Compare (${comparedProducts.length}/3)`
              : `1 Selected · Pick 1+`}
          </span>
        </button>
      )}

      <CompareProductsModal
        open={isCompareOpen}
        products={comparedProducts}
        onClose={() => setIsCompareOpen(false)}
        onRemoveProduct={handleToggleCompare}
        onClearAll={handleClearCompare}
        onSelectProduct={handleProductOpen}
        onQuickAdd={onQuickAdd}
      />
    </div>
  );
};

