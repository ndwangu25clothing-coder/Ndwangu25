import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ZoomableProductImageProps {
  product: Pick<Product, 'name' | 'category' | 'imageUrl' | 'visualKey' | 'colorway'>;
  overrideImageUrl?: string;
}

export const ZoomableProductImage: React.FC<ZoomableProductImageProps> = ({
  product,
  overrideImageUrl,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [imgError, setImgError] = useState(false);
  const [isHoverZoomed, setIsHoverZoomed] = useState(false);
  const [isTouchLockedZoom, setIsTouchLockedZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const src = overrideImageUrl || product.imageUrl;
  const isZoomed = isHoverZoomed || isTouchLockedZoom;

  useEffect(() => {
    setImgError(false);
    setIsHoverZoomed(false);
    setIsTouchLockedZoom(false);
    setOrigin({ x: 50, y: 50 });
  }, [src, product.name]);

  const updateOriginFromClientPoint = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      setIsHoverZoomed(true);
      updateOriginFromClientPoint(e.clientX, e.clientY);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      if (!isHoverZoomed) setIsHoverZoomed(true);
      updateOriginFromClientPoint(e.clientX, e.clientY);
    } else if (isTouchLockedZoom) {
      updateOriginFromClientPoint(e.clientX, e.clientY);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      setIsHoverZoomed(false);
      if (!isTouchLockedZoom) {
        setOrigin({ x: 50, y: 50 });
      }
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Allow click/tap to toggle locked zoom (essential on touch phones & keyboard/click users)
    updateOriginFromClientPoint(e.clientX, e.clientY);
    setIsTouchLockedZoom((prev) => {
      const next = !prev;
      if (!next) {
        setIsHoverZoomed(false);
        setOrigin({ x: 50, y: 50 });
      }
      return next;
    });
  };

  const handleToggleButton = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setOrigin({ x: 50, y: 50 });
    setIsTouchLockedZoom((prev) => {
      const next = !prev;
      if (!next) setIsHoverZoomed(false);
      return next;
    });
  };

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleImageClick}
        role="region"
        aria-label={`${product.name} interactive fabric zoom viewer`}
        className={`relative w-full aspect-[4/3] overflow-hidden bg-[#0B0B0D] border border-zinc-200 rounded-2xl select-none ${
          isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
        } ${isTouchLockedZoom ? 'touch-none' : 'touch-pan-y'}`}
      >
        <div
          className="w-full h-full transition-transform duration-150 ease-out will-change-transform"
          style={{
            transformOrigin: `${origin.x}% ${origin.y}%`,
            transform: isZoomed ? 'scale(2.25)' : 'scale(1)',
          }}
        >
          {src && !imgError ? (
            <img
              src={src}
              alt={`${product.name} — ${product.colorway}`}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setImgError(true)}
              className="w-full h-full object-contain p-1"
            />
          ) : (
            <ProductVisual product={product} overrideImageUrl={overrideImageUrl} />
          )}
        </div>

        {/* Accessible Corner Zoom Control (min 44x44px touch target) */}
        <button
          type="button"
          onClick={handleToggleButton}
          aria-pressed={isZoomed}
          aria-label={isZoomed ? 'Reset image zoom' : 'Zoom in to inspect fabric'}
          className="absolute bottom-3 right-3 z-10 min-h-[44px] min-w-[44px] px-3 flex items-center justify-center gap-1.5 rounded-xl bg-black/75 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold hover:bg-[#008C45] transition-colors"
        >
          {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
          <span className="hidden sm:inline">{isZoomed ? 'Reset' : '2.2× Zoom'}</span>
        </button>
      </div>

      <div className="flex items-center justify-between text-xs text-zinc-500 px-1">
        <span>
          {isZoomed
            ? 'Move cursor or finger across garment to inspect stitching & fabric.'
            : 'Hover or tap image to inspect fabric weave & crest embroidery.'}
        </span>
        <span className="font-mono-num text-zinc-600 font-medium shrink-0 ml-2">
          {isZoomed ? '2.25×' : '1.0×'}
        </span>
      </div>
    </div>
  );
};
