import React, { useState } from 'react';
import type { Product, VisualKey } from '../types';

interface ProductVisualProps {
  product: Pick<Product, 'name' | 'category' | 'imageUrl' | 'visualKey' | 'colorway'>;
  overrideImageUrl?: string;
  className?: string;
}

const GarmentSvg: React.FC<{ visualKey: VisualKey; category: string }> = ({ visualKey }) => {
  switch (visualKey) {
    case 'tee-black':
    case 'tee-white': {
      const dark = visualKey === 'tee-black';
      const fill = dark ? '#111113' : '#FFFFFF';
      const stroke = dark ? '#27272A' : '#D4D4D8';
      const textFill = dark ? '#FAFAFA' : '#0A0A0B';
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill={dark ? '#ECECEE' : '#161618'} />
          <path
            d="M110 42 L134 34 Q160 48 186 34 L210 42 L248 76 L228 106 L208 92 L208 202 L112 202 L112 92 L92 106 L72 76 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
          <text
            x="160"
            y="108"
            textAnchor="middle"
            fill={textFill}
            fontSize="13"
            fontWeight="800"
            fontFamily="Barlow Condensed, sans-serif"
            letterSpacing="2"
          >
            NDWANGU 2.5
          </text>
          <text
            x="160"
            y="123"
            textAnchor="middle"
            fill={dark ? '#A1A1AA' : '#52525B'}
            fontSize="7.5"
            fontWeight="600"
            letterSpacing="2.4"
          >
            KOTINI LIFESTYLE
          </text>
          {/* Woven Italian tricolor hem tag */}
          <rect x="122" y="190" width="5" height="9" fill="#008C45" />
          <rect x="127" y="190" width="5" height="9" fill="#FAFAFA" />
          <rect x="132" y="190" width="5" height="9" fill="#CD212A" />
        </svg>
      );
    }

    case 'hoodie-zip':
    case 'hoodie-black': {
      const chalk = visualKey === 'hoodie-zip';
      const fill = chalk ? '#F4F4F5' : '#121215';
      const stroke = chalk ? '#D4D4D8' : '#27272A';
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill={chalk ? '#18181B' : '#E9E8E4'} />
          <path
            d="M126 36 Q160 22 194 36 L210 52 L246 84 L232 158 L210 156 L208 198 L112 198 L110 156 L88 158 L74 84 L110 52 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2"
          />
          {/* Hood opening */}
          <path d="M132 42 Q160 66 188 42 Q160 28 132 42 Z" fill={chalk ? '#E4E4E7' : '#09090B'} />
          {/* Center zip */}
          <line x1="160" y1="60" x2="160" y2="196" stroke="#71717A" strokeWidth="2" strokeDasharray="3 2" />
          {/* Tricolore cuff detail */}
          <rect x="86" y="150" width="24" height="3" fill="#008C45" />
          <rect x="86" y="153" width="24" height="3" fill="#CD212A" />
          <rect x="210" y="150" width="24" height="3" fill="#008C45" />
          <rect x="210" y="153" width="24" height="3" fill="#CD212A" />
        </svg>
      );
    }

    case 'tracksuit-nylon':
    case 'tracksuit-black': {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#E6E5E0" />
          {/* Track jacket */}
          <path
            d="M74 44 L108 36 L142 44 L164 82 L148 92 L138 78 L138 148 L78 148 L78 78 L68 92 L52 82 Z"
            fill="#141417"
            stroke="#27272A"
            strokeWidth="2"
          />
          <rect x="78" y="76" width="3" height="72" fill="#008C45" />
          <rect x="81" y="76" width="3" height="72" fill="#CD212A" />
          {/* Track pants */}
          <path
            d="M178 62 L248 62 L254 202 L224 202 L213 114 L202 202 L172 202 Z"
            fill="#141417"
            stroke="#27272A"
            strokeWidth="2"
          />
          <rect x="244" y="64" width="3" height="136" fill="#008C45" />
          <rect x="247" y="64" width="3" height="136" fill="#CD212A" />
        </svg>
      );
    }

    case 'cap-red':
    case 'cap-black': {
      const red = visualKey === 'cap-red';
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#141416" />
          {/* Crown */}
          <path
            d="M84 140 C84 82 122 56 162 56 C204 56 234 86 236 140 Z"
            fill={red ? '#CD212A' : '#1F1F23'}
            stroke="#3F3F46"
            strokeWidth="2"
          />
          {/* Visor */}
          <path d="M84 140 Q158 124 260 154 Q186 172 84 146 Z" fill="#09090B" />
          {/* Embroidery badge */}
          <text
            x="164"
            y="108"
            textAnchor="middle"
            fill="#FAFAFA"
            fontSize="16"
            fontWeight="800"
            fontFamily="Barlow Condensed, sans-serif"
            letterSpacing="2"
          >
            2.5
          </text>
          <rect x="148" y="114" width="10" height="3" fill="#008C45" />
          <rect x="158" y="114" width="10" height="3" fill="#FAFAFA" />
          <rect x="168" y="114" width="10" height="3" fill="#CD212A" />
        </svg>
      );
    }

    case 'bucket-white':
    case 'bucket-black': {
      const white = visualKey === 'bucket-white';
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill={white ? '#18181B' : '#E8E7E3'} />
          <path
            d="M112 66 Q160 58 208 66 L218 128 L102 128 Z"
            fill={white ? '#FAFAFA' : '#141416'}
            stroke={white ? '#D4D4D8' : '#27272A'}
            strokeWidth="2"
          />
          {/* Tricolore crown band */}
          <rect x="103" y="116" width="38" height="6" fill="#008C45" />
          <rect x="141" y="116" width="38" height="6" fill="#FAFAFA" />
          <rect x="179" y="116" width="38" height="6" fill="#CD212A" />
          {/* Brim */}
          <path
            d="M102 128 L66 168 Q160 184 254 168 L218 128 Z"
            fill={white ? '#F4F4F5' : '#0B0B0D'}
            stroke={white ? '#D4D4D8' : '#27272A'}
            strokeWidth="2"
          />
        </svg>
      );
    }

    case 'shoe-runner':
    case 'shoe-black': {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#ECEBE7" />
          {/* Shoe body */}
          <path
            d="M68 152 L74 102 L106 96 L142 124 L182 108 L244 134 C260 140 264 156 254 164 L68 164 Z"
            fill="#141416"
          />
          {/* Chalk chunky sole */}
          <path d="M64 162 L258 162 L254 182 Q160 188 66 180 Z" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
          {/* Heel stabilizer in Italian green + red */}
          <rect x="74" y="142" width="20" height="7" fill="#008C45" />
          <rect x="74" y="149" width="20" height="7" fill="#CD212A" />
          {/* Laces */}
          <line x1="150" y1="118" x2="174" y2="112" stroke="#FAFAFA" strokeWidth="2.5" />
          <line x1="162" y1="125" x2="186" y2="119" stroke="#FAFAFA" strokeWidth="2.5" />
          <line x1="174" y1="132" x2="198" y2="126" stroke="#FAFAFA" strokeWidth="2.5" />
        </svg>
      );
    }

    case 'crossbody': {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#E8E7E3" />
          {/* Strap */}
          <path d="M96 42 L114 96 M224 42 L206 96" stroke="#18181B" strokeWidth="14" strokeLinecap="round" />
          {/* Main pouch */}
          <rect x="104" y="88" width="112" height="114" rx="10" fill="#121214" stroke="#27272A" strokeWidth="2" />
          {/* Front pocket */}
          <rect x="116" y="132" width="88" height="54" rx="5" fill="#1D1D21" stroke="#3F3F46" strokeWidth="1.5" />
          {/* Tricolore webbing strap detail */}
          <rect x="104" y="106" width="112" height="4" fill="#008C45" />
          <rect x="104" y="110" width="112" height="4" fill="#FAFAFA" />
          <rect x="104" y="114" width="112" height="4" fill="#CD212A" />
          <text
            x="160"
            y="164"
            textAnchor="middle"
            fill="#FAFAFA"
            fontSize="11"
            fontWeight="700"
            fontFamily="Barlow Condensed, sans-serif"
            letterSpacing="2"
          >
            NDWANGU 2.5
          </text>
        </svg>
      );
    }

    case 'socks':
    default: {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <rect width="320" height="240" fill="#161618" />
          {/* Left sock (Black) */}
          <path d="M96 46 L132 46 L132 146 L160 176 L138 194 L96 154 Z" fill="#09090B" stroke="#27272A" strokeWidth="2" />
          <rect x="96" y="64" width="36" height="5" fill="#008C45" />
          <rect x="96" y="69" width="36" height="5" fill="#FAFAFA" />
          <rect x="96" y="74" width="36" height="5" fill="#CD212A" />
          {/* Right sock (White) */}
          <path d="M174 46 L210 46 L210 146 L238 176 L216 194 L174 154 Z" fill="#FAFAFA" stroke="#D4D4D8" strokeWidth="2" />
          <rect x="174" y="64" width="36" height="5" fill="#008C45" />
          <rect x="174" y="69" width="36" height="5" fill="#0A0A0B" />
          <rect x="174" y="74" width="36" height="5" fill="#CD212A" />
        </svg>
      );
    }
  }
};

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  overrideImageUrl,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const src = overrideImageUrl || product.imageUrl;

  return (
    <div className={`relative w-full aspect-[4/3] overflow-hidden bg-[#0B0B0D] ${className}`}>
      {src && !imgError ? (
        <img
          src={src}
          alt={`${product.name} — ${product.colorway}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain p-1 transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
          <GarmentSvg visualKey={product.visualKey} category={product.category} />
        </div>
      )}
    </div>
  );
};
