import React, { useState } from 'react';
import { OFFICIAL_LOGO_IMAGE } from '../utils/format';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export const BrandMark: React.FC<BrandMarkProps> = ({ variant = 'dark', size = 'md' }) => {
  const [imgError, setImgError] = useState(false);
  const isLight = variant === 'light';
  const boxClass =
    size === 'lg'
      ? 'w-16 h-16'
      : size === 'sm'
      ? 'w-10 h-10'
      : 'w-12 h-12';

  return (
    <div className="inline-flex items-center gap-3.5 select-none">
      <div
        className={`${boxClass} relative flex items-center justify-center rounded-full border ${
          isLight ? 'bg-black border-white/25' : 'bg-black border-zinc-800'
        } overflow-hidden shrink-0`}
      >
        {!imgError ? (
          <img
            src={OFFICIAL_LOGO_IMAGE}
            alt="NDWANGU 2.5 Official Sewing Machine Crest Logo"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover scale-125"
          />
        ) : (
          <span className="font-display font-extrabold text-white text-sm">N2.5</span>
        )}
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight ${
            size === 'lg' ? 'text-2xl sm:text-3xl' : size === 'sm' ? 'text-lg' : 'text-xl'
          } ${isLight ? 'text-white' : 'text-[#0A0A0B]'}`}
        >
          NDWANGU 2.5
        </span>
        <span
          className={`text-[11px] font-semibold tracking-[0.22em] uppercase mt-1 ${
            isLight ? 'text-zinc-300' : 'text-zinc-600'
          }`}
        >
          Kotini Lifestyle
        </span>
      </div>
    </div>
  );
};

export const TricoloreBar: React.FC<{ className?: string }> = ({ className = 'h-1 w-16' }) => (
  <div className={`grid grid-cols-3 overflow-hidden rounded-xs ${className}`} aria-hidden="true">
    <span className="bg-[#008C45]" />
    <span className="bg-white border-y border-zinc-200" />
    <span className="bg-[#CD212A]" />
  </div>
);
