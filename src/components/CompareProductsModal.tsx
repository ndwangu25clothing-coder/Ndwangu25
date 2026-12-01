import React, { useEffect } from 'react';
import { ArrowLeftRight, Check, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types';
import { formatZAR } from '../utils/format';
import { TricoloreBar } from './BrandMark';
import { ProductVisual } from './ProductVisual';

interface CompareProductsModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemoveProduct: (productId: string) => void;
  onClearAll: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

function getSwatchHex(colorLabel: string): string {
  const lower = colorLabel.toLowerCase();
  if (lower.includes('italian green') || lower.includes('green')) return '#008C45';
  if (lower.includes('italian red') || lower.includes('red')) return '#CD212A';
  if (lower.includes('white')) return '#FFFFFF';
  if (lower.includes('cream')) return '#F3EFE0';
  if (lower.includes('tan') || lower.includes('beige') || lower.includes('camel')) return '#C8A27A';
  if (lower.includes('navy') || lower.includes('blue')) return '#1E3A8A';
  if (lower.includes('grey') || lower.includes('gray')) return '#71717A';
  return '#0A0A0B';
}

function getColorList(product: Product): string[] {
  if (product.colorOptions && product.colorOptions.length > 0) {
    return product.colorOptions;
  }
  return product.colorway
    .split(/[·/]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export const CompareProductsModal: React.FC<CompareProductsModalProps> = ({
  open,
  products,
  onClose,
  onRemoveProduct,
  onClearAll,
  onSelectProduct,
  onQuickAdd,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const prices = products.map((p) => p.priceZar);
  const minPrice = prices.length > 1 ? Math.min(...prices) : null;
  const maxPrice = prices.length > 1 ? Math.max(...prices) : null;
  const hasPriceDifference = minPrice !== null && maxPrice !== null && minPrice !== maxPrice;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-5xl max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-zinc-200 shadow-xl p-5 sm:p-7 space-y-5"
      >
        <div className="sm:hidden w-10 h-1.5 bg-zinc-300 rounded-full mx-auto -mt-1 mb-2" aria-hidden="true" />

        {/* Modal Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#008C45]" />
              <span>NDWANGU 2.5 · Side-by-Side Comparison ({products.length} of 3)</span>
            </div>
            <h2 id="compare-modal-title" className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A0A0B]">
              Compare Kotini Pieces
            </h2>
            <TricoloreBar className="h-1 w-14" />
          </div>

          <div className="flex items-center gap-2">
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  onClose();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:border-[#CD212A] hover:text-[#CD212A] transition-colors"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-zinc-200 text-[#0A0A0B] hover:bg-zinc-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm font-medium text-zinc-600">No products selected for comparison.</p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold"
            >
              Back to Shop
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto border border-zinc-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 align-top">
                  <th
                    scope="col"
                    className="w-32 sm:w-44 min-w-[120px] p-4 bg-zinc-50 text-xs font-semibold text-zinc-500 sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Product Overview
                  </th>
                  {products.map((product) => (
                    <th
                      key={product.id}
                      scope="col"
                      className="min-w-[215px] w-1/3 p-4 bg-white align-top border-r last:border-r-0 border-zinc-100 font-normal"
                    >
                      <div className="space-y-3">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(product);
                            }}
                            className="block w-full rounded-lg overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-[#008C45]"
                          >
                            <ProductVisual product={product} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveProduct(product.id)}
                            aria-label={`Remove ${product.name} from comparison`}
                            className="absolute top-2 right-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full bg-white/95 border border-zinc-200 text-zinc-600 hover:text-[#CD212A] hover:border-[#CD212A] transition-colors shadow-xs"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-1">
                          <p className="text-xs text-zinc-500">
                            {product.category} · {product.sku}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(product);
                            }}
                            className="text-left font-display text-base font-bold text-[#0A0A0B] hover:text-[#008C45] transition-colors leading-snug"
                          >
                            {product.name}
                          </button>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-200 text-xs sm:text-sm">
                {/* Price Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-top sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Price (ZAR)
                  </th>
                  {products.map((product) => {
                    const isLowest = hasPriceDifference && product.priceZar === minPrice;
                    const pointsEarned = Math.max(1, Math.floor(product.priceZar / 10));
                    const savingsZar =
                      product.compareAtZar && product.compareAtZar > product.priceZar
                        ? product.compareAtZar - product.priceZar
                        : 0;

                    return (
                      <td
                        key={product.id}
                        className={`p-4 align-top border-r last:border-r-0 border-zinc-100 ${
                          isLowest ? 'bg-emerald-50/40' : 'bg-white'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-mono-num text-base sm:text-lg font-extrabold text-[#0A0A0B]">
                              {formatZAR(product.priceZar)}
                            </span>
                            {product.compareAtZar && product.compareAtZar > product.priceZar && (
                              <span className="font-mono-num text-xs text-zinc-400 line-through">
                                {formatZAR(product.compareAtZar)}
                              </span>
                            )}
                          </div>
                          {savingsZar > 0 && (
                            <p className="text-xs font-semibold text-[#CD212A]">
                              Save {formatZAR(savingsZar)}
                            </p>
                          )}
                          <p className="text-xs text-zinc-500">
                            Earn <span className="font-mono-num font-semibold text-[#0A0A0B]">+{pointsEarned}</span> Kotini pts
                          </p>
                          {isLowest && (
                            <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#008C45]">
                              <Check className="w-3.5 h-3.5" />
                              <span>Lowest Price</span>
                            </p>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Available Colors Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-top sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Available Colors
                  </th>
                  {products.map((product) => {
                    const colors = getColorList(product);
                    return (
                      <td key={product.id} className="p-4 align-top bg-white border-r last:border-r-0 border-zinc-100">
                        <div className="space-y-2">
                          <ul className="space-y-1.5">
                            {colors.map((colorName) => (
                              <li key={colorName} className="flex items-center gap-2 text-xs text-zinc-700 font-medium">
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-zinc-300 shrink-0"
                                  style={{ backgroundColor: getSwatchHex(colorName) }}
                                  aria-hidden="true"
                                />
                                <span>{colorName}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-[11px] text-zinc-500 leading-snug">{product.colorway}</p>
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Fabric & Material Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-top sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Fabric &amp; Build
                  </th>
                  {products.map((product) => (
                    <td key={product.id} className="p-4 align-top bg-white border-r last:border-r-0 border-zinc-100 text-xs text-zinc-700 leading-relaxed">
                      {product.fabric}
                    </td>
                  ))}
                </tr>

                {/* Available Sizes Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-top sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Size Range
                  </th>
                  {products.map((product) => (
                    <td key={product.id} className="p-4 align-top bg-white border-r last:border-r-0 border-zinc-100">
                      <span className="font-mono-num text-xs font-semibold text-[#0A0A0B]">
                        {product.sizes.join(' · ')}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Availability Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-top sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Availability
                  </th>
                  {products.map((product) => {
                    const outOfStock = product.stock <= 0;
                    const lowStock = product.stock > 0 && product.stock <= 5;
                    return (
                      <td key={product.id} className="p-4 align-top bg-white border-r last:border-r-0 border-zinc-100 text-xs font-semibold">
                        {outOfStock ? (
                          <span className="text-[#CD212A]">Sold Out</span>
                        ) : lowStock ? (
                          <span className="text-[#CD212A] font-mono-num">
                            Only {product.stock} left in stock
                          </span>
                        ) : (
                          <span className="text-[#008C45] font-mono-num">
                            In Stock ({product.stock} ready)
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Key Features / Description Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-top sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Features &amp; Fit
                  </th>
                  {products.map((product) => (
                    <td key={product.id} className="p-4 align-top bg-white border-r last:border-r-0 border-zinc-100 text-xs text-zinc-600 leading-relaxed">
                      {product.description}
                    </td>
                  ))}
                </tr>

                {/* Actions Row */}
                <tr>
                  <th
                    scope="row"
                    className="p-4 bg-zinc-50 font-semibold text-[#0A0A0B] align-middle sticky left-0 z-10 border-r border-zinc-200"
                  >
                    Actions
                  </th>
                  {products.map((product) => {
                    const outOfStock = product.stock <= 0;
                    return (
                      <td key={product.id} className="p-4 align-middle bg-white border-r last:border-r-0 border-zinc-100">
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => onQuickAdd(product)}
                            className="min-h-[44px] w-full px-4 py-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A0A0B] hover:bg-[#008C45] text-white text-xs font-semibold transition-colors disabled:bg-zinc-200 disabled:text-zinc-500"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(product);
                            }}
                            className="min-h-[44px] w-full px-4 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-[#0A0A0B] hover:border-[#0A0A0B] transition-colors"
                          >
                            View Full Details
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
