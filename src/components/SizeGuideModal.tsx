import React, { useEffect, useState } from 'react';
import { MessageCircle, Ruler, X } from 'lucide-react';
import type { ProductCategory } from '../types';
import { BUSINESS_INFO } from '../utils/format';
import { TricoloreBar } from './BrandMark';

type GuideTab = 'tshirts' | 'hoodies' | 'trousers';

interface SizeGuideModalProps {
  open: boolean;
  initialCategory: ProductCategory;
  selectedSize?: string;
  availableSizes?: string[];
  onSelectSize?: (size: string) => void;
  onClose: () => void;
}

interface MeasurementRow {
  size: string;
  valuesCm: [number, number, number, number];
}

const GUIDE_DATA: Record<
  GuideTab,
  {
    label: string;
    fitNote: string;
    columns: [string, string, string, string];
    rows: MeasurementRow[];
  }
> = {
  tshirts: {
    label: 'T-Shirts',
    fitNote: 'Relaxed South African unisex cut. Take your normal size for an everyday fit, or size up for an oversized kotini drape.',
    columns: ['Chest', 'Length', 'Shoulder', 'Sleeve'],
    rows: [
      { size: 'S', valuesCm: [102, 70, 46, 21] },
      { size: 'M', valuesCm: [108, 72, 48, 22] },
      { size: 'L', valuesCm: [114, 75, 51, 23] },
      { size: 'XL', valuesCm: [120, 77, 53, 24] },
      { size: '2XL', valuesCm: [126, 80, 56, 25] },
      { size: '3XL', valuesCm: [132, 82, 58, 26] },
    ],
  },
  hoodies: {
    label: 'Hoodies',
    fitNote: 'Heavyweight fleece with ribbed cuffs and kangaroo pocket. Pre-shrunk combed cotton; size up if layering over thick tees.',
    columns: ['Chest', 'Length', 'Shoulder', 'Sleeve'],
    rows: [
      { size: 'S', valuesCm: [108, 68, 49, 62] },
      { size: 'M', valuesCm: [114, 70, 51, 63] },
      { size: 'L', valuesCm: [120, 73, 54, 65] },
      { size: 'XL', valuesCm: [126, 75, 56, 66] },
      { size: '2XL', valuesCm: [132, 78, 59, 68] },
      { size: '3XL', valuesCm: [138, 80, 61, 69] },
    ],
  },
  trousers: {
    label: 'Pants & Tracksuits',
    fitNote: 'Tapered streetwear track trouser with elasticated drawcord waistband. Waist shows relaxed garment circumference.',
    columns: ['Waist', 'Hip', 'Inseam', 'Outseam'],
    rows: [
      { size: 'S', valuesCm: [76, 100, 76, 102] },
      { size: 'M', valuesCm: [81, 105, 77, 104] },
      { size: 'L', valuesCm: [86, 110, 78, 106] },
      { size: 'XL', valuesCm: [92, 116, 79, 108] },
      { size: '2XL', valuesCm: [98, 122, 80, 110] },
      { size: '3XL', valuesCm: [104, 128, 81, 112] },
    ],
  },
};

function defaultTabForCategory(category: ProductCategory): GuideTab {
  if (category === 'Hoodies') return 'hoodies';
  if (category === 'Tracksuits') return 'trousers';
  return 'tshirts';
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  open,
  initialCategory,
  selectedSize,
  availableSizes,
  onSelectSize,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>(() => defaultTabForCategory(initialCategory));
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');

  useEffect(() => {
    if (open) {
      setActiveTab(defaultTabForCategory(initialCategory));
    }
  }, [open, initialCategory]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const current = GUIDE_DATA[activeTab];
  const formatVal = (cm: number) =>
    unit === 'cm' ? `${cm}` : `${(cm / 2.54).toFixed(1)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-zinc-200 shadow-xl p-5 sm:p-7 space-y-5"
      >
        <div className="sm:hidden w-10 h-1.5 bg-zinc-300 rounded-full mx-auto -mt-1 mb-2" aria-hidden="true" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
              <Ruler className="w-3.5 h-3.5 text-[#008C45]" />
              <span>NDWANGU 2.5 · South African Fit Chart</span>
            </div>
            <h2 id="size-guide-title" className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A0A0B]">
              Garment Size Guide
            </h2>
            <TricoloreBar className="h-1 w-14" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-zinc-200 text-[#0A0A0B] hover:bg-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs & Unit Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['tshirts', 'hoodies', 'trousers'] as GuideTab[]).map((tabKey) => {
              const active = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0A0A0B] text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:text-[#0A0A0B]'
                  }`}
                >
                  {GUIDE_DATA[tabKey].label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center p-1 bg-zinc-100 rounded-xl" role="group" aria-label="Measurement unit">
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                unit === 'cm' ? 'bg-white text-[#0A0A0B] shadow-xs' : 'text-zinc-600'
              }`}
            >
              cm
            </button>
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                unit === 'in' ? 'bg-white text-[#0A0A0B] shadow-xs' : 'text-zinc-600'
              }`}
            >
              in
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">{current.fitNote}</p>

        {/* Measurements Table */}
        <div className="overflow-x-auto border border-zinc-200 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-[#0A0A0B]">
                <th className="py-3 px-4">Size</th>
                {current.columns.map((col) => (
                  <th key={col} className="py-3 px-4">
                    {col} ({unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs sm:text-sm">
              {current.rows.map((row) => {
                const isSelected = selectedSize === row.size;
                const isSelectable = Boolean(onSelectSize && availableSizes?.includes(row.size));
                return (
                  <tr
                    key={row.size}
                    onClick={() => {
                      if (isSelectable && onSelectSize) {
                        onSelectSize(row.size);
                        onClose();
                      }
                    }}
                    className={`transition-colors ${
                      isSelected ? 'bg-emerald-50/80' : 'hover:bg-zinc-50/70'
                    } ${isSelectable ? 'cursor-pointer' : ''}`}
                  >
                    <td className="py-3 px-4 font-semibold text-[#0A0A0B]">
                      <span className="inline-flex items-center gap-2">
                        {isSelected && <span className="w-2 h-2 rounded-full bg-[#008C45]" aria-hidden="true" />}
                        <span>{row.size}</span>
                      </span>
                    </td>
                    {row.valuesCm.map((val, idx) => (
                      <td key={idx} className="py-3 px-4 font-mono-num text-zinc-700">
                        {formatVal(val)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* How to Measure & WhatsApp Help */}
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-2.5 text-xs text-zinc-600">
          <p className="font-semibold text-[#0A0A0B]">How to Measure Your Fit</p>
          <p>
            <strong>Chest / Waist:</strong> Measure flat across a favourite well-fitting garment and double for circumference, or measure comfortably around your body. <strong>Length:</strong> Highest shoulder seam straight down to hem.
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#008C45]">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Need sizing help? WhatsApp {BUSINESS_INFO.whatsapp}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#0A0A0B] text-white text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
