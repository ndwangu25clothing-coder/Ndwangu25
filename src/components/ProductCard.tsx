import React from 'react';
import { ArrowLeftRight, Check, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { formatZAR } from '../utils/format';
import { ProductVisual } from './ProductVisual';
import { WishlistButton } from './WishlistButton';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  isCompared?: boolean;
  compareAtLimit?: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare?: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  isCompared = false,
  compareAtLimit = false,
  onSelectProduct,
  onQuickAdd,
  onToggleWishlist,
  onToggleCompare,
}) => {
  const outOfStock = product.stock <= 0;
  const tagLabel = outOfStock
    ? 'Sold Out'
    : product.isNewArrival
    ? 'New Arrival'
    : product.isBestSeller
    ? 'Best Seller'
    : 'In Stock';

  return (
    <article
      className={`group flex flex-col bg-white border rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isCompared ? 'border-[#008C45] ring-1 ring-[#008C45]/25' : 'border-zinc-200/90'
      }`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#008C45]"
          aria-label={`View ${product.name}`}
        >
          <ProductVisual product={product} />
        </button>

        <WishlistButton
          isWishlisted={isWishlisted}
          productName={product.name}
          variant="card"
          onToggle={() => onToggleWishlist(product.id)}
        />
      </div>

      <div className="flex flex-col flex-1 p-4 gap-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <span className="truncate">{product.category} · {tagLabel}</span>
          {onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              aria-pressed={isCompared}
              aria-label={
                isCompared
                  ? `Remove ${product.name} from compare`
                  : `Add ${product.name} to compare`
              }
              className={`min-h-[40px] -my-1.5 px-2.5 inline-flex items-center gap-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                isCompared
                  ? 'bg-[#008C45] border-[#008C45] text-white'
                  : compareAtLimit
                  ? 'bg-zinc-50 border-zinc-200 text-zinc-400 hover:border-zinc-300'
                  : 'bg-white border-zinc-200 text-zinc-700 hover:border-[#0A0A0B] hover:text-[#0A0A0B]'
              }`}
            >
              {isCompared ? (
                <Check className="w-3 h-3 shrink-0" />
              ) : (
                <ArrowLeftRight className="w-3 h-3 shrink-0" />
              )}
              <span>{isCompared ? 'Compared' : 'Compare'}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#008C45] rounded-xs"
        >
          <h3 className="text-[15px] sm:text-base font-semibold text-[#0A0A0B] leading-snug line-clamp-1 group-hover:text-[#008C45] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="text-xs text-zinc-500 truncate">{product.colorway}</p>

        <div className="mt-auto pt-2 flex items-center justify-between gap-3 border-t border-zinc-100">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-[15px] font-semibold text-[#0A0A0B]">
              {formatZAR(product.priceZar)}
            </span>
            {product.compareAtZar && product.compareAtZar > product.priceZar && (
              <span className="font-mono-num text-xs text-zinc-400 line-through">
                {formatZAR(product.compareAtZar)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product)}
            className="min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A0A0B] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors hover:bg-[#008C45] disabled:bg-zinc-200 disabled:text-zinc-500 active:scale-[0.98]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
