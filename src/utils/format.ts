import type { Category, DeliveryMethod, SouthAfricanProvince } from '../types';

export const OFFICIAL_LOGO_IMAGE = '/assets/aistudio/file_0000000061f88211a444960c8db715b0_f2dc0abf.png';
export const STOREFRONT_HERO_IMAGE = '/assets/aistudio/file_0000000003bc8210b5f030ef154a456d_b84c675b.png';
export const CULTURE_SHOWCASE_IMAGE = '/assets/aistudio/file_000000006d3082308a93bd6456aa20ab_227aea5f.png';
export const MASTER_CATALOG_IMAGE = '/assets/aistudio/dd6a8a6f3a58e2977ee1761cf3bf274e2bb4471cd1694b0ecae1c7e74d07fb8d_fe9ed871.png';
export const STORE_FLOORPLAN_IMAGE = '/assets/aistudio/file_0000000009c0821095a9b113c5eeb260_378ba1b1.png';
export const BRAND_THEME_BACKGROUND = '/assets/aistudio/file_0000000031288211b4640fa0583c5dcf_e02d421f.png';
export const PVC_CAP_IMAGE = '/assets/aistudio/file_00000000ca908243b8a8bf209a79a730_f17e0f59.png';

export const BUSINESS_INFO = {
  brandName: 'NDWANGU 2.5',
  subBrand: 'KOTINI LIFESTYLE',
  tagline: 'More Than Fashion · Wear Your Culture',
  founder: 'Stozman 2.5 (CEO & Founder)',
  address: '4542 Jordan Streets, Duduza, 1496',
  whatsapp: '065 839 8931',
  whatsappInternational: '27658398931',
  facebook: 'ndwangu2.5',
  tiktok: 'ndwangu 2.5',
  instagram: '@Ndwangukotinilifestyle2.5',
};

export const CATEGORIES: Category[] = [
  'All',
  'T-Shirts',
  'Hoodies',
  'Tracksuits',
  'Caps',
  'Bucket Hats',
  'Shoes',
  'Accessories',
];

export const SA_PROVINCES: SouthAfricanProvince[] = [
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
];

export const DELIVERY_OPTIONS: Array<{
  id: DeliveryMethod;
  label: string;
  eta: string;
  baseCostZar: number;
  freeThresholdZar: number | null;
  detail: string;
}> = [
  {
    id: 'courier_standard',
    label: 'The Courier Guy — Nationwide Door-to-Door',
    eta: '2–4 Business Days',
    baseCostZar: 99,
    freeThresholdZar: 1000,
    detail: 'Free nationwide delivery on orders over R 1,000 across all 9 SA provinces.',
  },
  {
    id: 'courier_express',
    label: 'The Courier Guy — Overnight Express',
    eta: 'Next Business Day',
    baseCostZar: 165,
    freeThresholdZar: null,
    detail: 'Priority air/road express to Johannesburg, Duduza, Pretoria, Cape Town, and Durban.',
  },
  {
    id: 'pargo_pickup',
    label: 'Pargo Click & Collect Locker / Store',
    eta: '2–3 Business Days',
    baseCostZar: 75,
    freeThresholdZar: 1000,
    detail: 'Collect at 3,000+ Clicks, Spar, and Engen pickup points nationwide.',
  },
];

export function formatZAR(amount: number): string {
  const formatted = new Intl.NumberFormat('en-ZA', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `R ${formatted}`;
}

export function formatDateZA(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export interface LoyaltyTier {
  id: 'tier_100' | 'tier_250' | 'tier_500';
  pointsRequired: number;
  title: string;
  discountZar: number;
  description: string;
}

export const LOYALTY_REWARD_TIERS: LoyaltyTier[] = [
  {
    id: 'tier_100',
    pointsRequired: 100,
    title: 'R 50 Kotini Drop Voucher',
    discountZar: 50,
    description: 'R 50 off any NDWANGU 2.5 tee, cap, or hoodie order.',
  },
  {
    id: 'tier_250',
    pointsRequired: 250,
    title: 'R 150 Streetwear Voucher',
    discountZar: 150,
    description: 'R 150 off hoodies, tracksuits, or platform sneakers.',
  },
  {
    id: 'tier_500',
    pointsRequired: 500,
    title: 'R 350 Kotini VIP Voucher',
    discountZar: 350,
    description: 'R 350 off your next full Kotini Lifestyle fit.',
  },
];

export function calculateKotiniPointsEarned(amountZar: number): number {
  if (!Number.isFinite(amountZar) || amountZar <= 0) return 0;
  return Math.max(1, Math.floor(amountZar / 10));
}

export function getLoyaltyProgress(points: number) {
  const safePoints = Math.max(0, Math.floor(points || 0));
  const tierName =
    safePoints >= 500
      ? 'Kotini VIP'
      : safePoints >= 250
      ? 'Kotini Crew'
      : safePoints >= 100
      ? 'Kotini Insider'
      : 'Kotini Member';

  const nextReward =
    LOYALTY_REWARD_TIERS.find((t) => safePoints < t.pointsRequired) ||
    LOYALTY_REWARD_TIERS[LOYALTY_REWARD_TIERS.length - 1];

  const pointsRemaining = Math.max(0, nextReward.pointsRequired - safePoints);
  const progressPct = Math.min(100, Math.round((safePoints / nextReward.pointsRequired) * 100));
  const isMaxTierUnlocked = safePoints >= LOYALTY_REWARD_TIERS[LOYALTY_REWARD_TIERS.length - 1].pointsRequired;

  return {
    safePoints,
    tierName,
    nextReward,
    pointsRemaining,
    progressPct,
    isMaxTierUnlocked,
  };
}

