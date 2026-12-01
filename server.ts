import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ORDER_STEPS = [
  'Order Placed',
  'Packed in Johannesburg',
  'Handed to Courier',
  'In Regional Transit',
  'Out for Delivery',
  'Delivered',
] as const;

type OrderStatus = (typeof ORDER_STEPS)[number];

interface StoredProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  priceZar: number;
  compareAtZar?: number;
  description: string;
  fabric: string;
  colorway: string;
  colorOptions?: string[];
  sizes: string[];
  stock: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  imageUrl?: string;
  galleryUrls?: string[];
  visualKey: string;
}

interface LoyaltyTransaction {
  id: string;
  type: 'bonus' | 'earned' | 'redeemed';
  points: number;
  description: string;
  orderNumber?: string;
  createdAt: string;
}

interface LoyaltyVoucher {
  code: string;
  label: string;
  discountZar: number;
  pointsSpent: number;
  redeemedAt: string;
  used: boolean;
}

const LOYALTY_TIERS: Array<{
  id: 'tier_100' | 'tier_250' | 'tier_500';
  pointsRequired: number;
  label: string;
  discountZar: number;
  prefix: string;
}> = [
  { id: 'tier_100', pointsRequired: 100, label: 'R 50 Kotini Drop Voucher', discountZar: 50, prefix: 'KOT50' },
  { id: 'tier_250', pointsRequired: 250, label: 'R 150 Streetwear Voucher', discountZar: 150, prefix: 'KOT150' },
  { id: 'tier_500', pointsRequired: 500, label: 'R 350 Kotini VIP Voucher', discountZar: 350, prefix: 'KOT350' },
];

interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  province: string;
  city: string;
  street: string;
  suburb: string;
  postalCode: string;
  kotiniPoints: number;
  lifetimePoints: number;
  pointsHistory: LoyaltyTransaction[];
  vouchers: LoyaltyVoucher[];
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredOrder {
  id: string;
  orderNumber: string;
  userId: string | null;
  createdAt: string;
  status: OrderStatus;
  waybill: string;
  courierPartner: string;
  estimatedDelivery: string;
  deliveryMethod: 'courier_standard' | 'courier_express' | 'pargo_pickup';
  paymentProvider: 'payfast' | 'ozow' | 'yoco' | 'cod';
  paymentState: 'Prepared (Awaiting Gateway)' | 'Cash on Delivery Scheduled';
  subtotalZar: number;
  discountZar: number;
  shippingZar: number;
  totalZar: number;
  promoCode?: string;
  kotiniPointsEarned?: number;
  address: {
    fullName: string;
    email: string;
    phone: string;
    street: string;
    suburb: string;
    city: string;
    province: string;
    postalCode: string;
  };
  items: Array<{
    productId: string;
    name: string;
    category: string;
    size: string;
    quantity: number;
    unitPriceZar: number;
    lineTotalZar: number;
  }>;
  timeline: Array<{
    step: OrderStatus;
    timestamp: string | null;
    note: string;
  }>;
}

interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
}

interface StoredReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  sizePurchased?: string;
  verifiedCustomer: boolean;
  createdAt: string;
}

interface StoreData {
  catalogVersion?: number;
  adminPasscodeHash: string | null;
  adminPasscodeSalt: string | null;
  products: StoredProduct[];
  users: StoredUser[];
  orders: StoredOrder[];
  newsletterSubscribers?: NewsletterSubscriber[];
  reviews?: StoredReview[];
}

const CATALOG_VERSION = 3;

const INITIAL_PRODUCTS: StoredProduct[] = [
  {
    id: 'ndw-hoodie-01',
    sku: 'NDW-HD-001',
    name: 'NDWANGU 2.5 Heritage Hoodie',
    category: 'Hoodies',
    priceZar: 499,
    compareAtZar: 650,
    description:
      'Quality business & street hoodie featuring embroidered NDWANGU 2.5 Kotini Lifestyle crest, strong metal-tip drawstrings, kangaroo pocket, ribbed cuffs, and warm inner fleece.',
    fabric: 'Soft Warm Combed Cotton Fleece',
    colorway: 'Black · Grey · Italian Green · Italian Red',
    colorOptions: ['Black', 'Grey', 'Italian Green', 'Italian Red'],
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    stock: 32,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_000000006a188210a74e54a090c8df14_9b0ce5b1.png',
    galleryUrls: [
      '/assets/aistudio/file_000000006a188210a74e54a090c8df14_9b0ce5b1.png',
      '/assets/aistudio/file_00000000920881f49312c4ba75393bc4_37fa9c3a.png',
    ],
    visualKey: 'hoodie-black',
  },
  {
    id: 'ndw-cap-04',
    sku: 'NDW-CP-017',
    name: 'NDWANGU 2.5 Iridescent PVC Visor 6-Panel Cap',
    category: 'Caps',
    priceZar: 249,
    compareAtZar: 320,
    description:
      'Signature 6-panel snapback cap featuring high-density front Ndwangu Kotini lifestyle 2.5 sewing-machine embroidery, curved rear lettering, woven Italian tricolore strap tag, and reflective iridescent PVC visor (Full & Half Visor editions).',
    fabric: '100% Brushed Cotton Crown · Reflective Iridescent PVC Visor',
    colorway: 'Jet Black / Iridescent PVC Visor · Tricolore Embroidery',
    colorOptions: ['Black', 'Italian Green', 'Italian Red'],
    sizes: ['Full Visor', 'Half Visor'],
    stock: 24,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_00000000ca908243b8a8bf209a79a730_f17e0f59.png',
    galleryUrls: [
      '/assets/aistudio/file_00000000ca908243b8a8bf209a79a730_f17e0f59.png',
      '/assets/aistudio/file_00000000a91081f487a3797cdd7b8a48_14e7464c.png',
    ],
    visualKey: 'cap-black',
  },
  {
    id: 'ndw-shoe-01',
    sku: 'NDW-SH-002',
    name: 'NDWANGU 2.5 Platform Sneaker — Obsidian Red',
    category: 'Shoes',
    priceZar: 1290,
    compareAtZar: 1550,
    description:
      'Walk Different. Iconic NDWANGU 2.5 platform sneaker in black knit upper with white stitched overlays, red accent detailing, signature 3-line 2.5 heel tab, and cushioned platform sole.',
    fabric: 'Breathable Knit Upper · Suede Overlays · Platform Rubber Sole',
    colorway: 'Black / White / Italian Red Accent',
    colorOptions: ['Black / White / Red'],
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    stock: 18,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_0000000014bc81f4b640dd41bca32e26_61b4d64b.png',
    galleryUrls: [
      '/assets/aistudio/file_0000000014bc81f4b640dd41bca32e26_61b4d64b.png',
      '/assets/aistudio/file_00000000de448210aa527bcf95552005_7f3fefcb.png',
    ],
    visualKey: 'shoe-black',
  },
  {
    id: 'ndw-shoe-02',
    sku: 'NDW-SH-003',
    name: 'NDWANGU 2.5 Stozman Platform Sneaker — Green',
    category: 'Shoes',
    priceZar: 1290,
    compareAtZar: 1550,
    description:
      'Signature Stozman 2.5 edition platform sneaker crafted with breathable Italian green & white knit, suede overlays, lace-up closure, and bold 2.5 heel marking.',
    fabric: 'Breathable Knit Upper · Suede Overlays · Platform Rubber Sole',
    colorway: 'Italian Green / White / Red Accent',
    colorOptions: ['Green / White / Red'],
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
    stock: 3,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_0000000072708210a6e7bd6185b8ba95_47f5fd28.png',
    galleryUrls: [
      '/assets/aistudio/file_0000000072708210a6e7bd6185b8ba95_47f5fd28.png',
      '/assets/aistudio/file_0000000014bc81f4b640dd41bca32e26_61b4d64b.png',
    ],
    visualKey: 'shoe-runner',
  },
  {
    id: 'ndw-tee-01',
    sku: 'NDW-TS-004',
    name: 'NDWANGU 2.5 Kotini Core T-Shirt',
    category: 'T-Shirts',
    priceZar: 299,
    description:
      'Tailored everyday NDWANGU 2.5 cotton tee featuring the circular sewing-machine Kotini Lifestyle 2.5 chest crest. Comfortable fit, durable stitching, and smart casual finish.',
    fabric: '100% Combed South African Cotton',
    colorway: 'Black · White · Italian Green · Italian Red',
    colorOptions: ['Black', 'White', 'Italian Green', 'Italian Red'],
    sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    stock: 48,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_00000000920881f49312c4ba75393bc4_37fa9c3a.png',
    galleryUrls: [
      '/assets/aistudio/file_00000000920881f49312c4ba75393bc4_37fa9c3a.png',
      '/assets/aistudio/dd6a8a6f3a58e2977ee1761cf3bf274e2bb4471cd1694b0ecae1c7e74d07fb8d_fe9ed871.png',
    ],
    visualKey: 'tee-black',
  },
  {
    id: 'ndw-tee-02',
    sku: 'NDW-TS-005',
    name: 'NDWANGU 2.5 Coding Lifestyle Polo',
    category: 'T-Shirts',
    priceZar: 399,
    description:
      'Jacquard-textured collar golf shirt with Italian green, white, and red collar and cuff tipping, embroidered crest, and 2.5 sleeve flag.',
    fabric: 'Textured Cotton Piqué Jacquard',
    colorway: 'Black · Italian Red · Italian Green',
    colorOptions: ['Black', 'Italian Red', 'Italian Green'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    stock: 2,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_00000000cfe08208827a75cc72280686_baea3fb6.png',
    galleryUrls: [
      '/assets/aistudio/file_00000000cfe08208827a75cc72280686_baea3fb6.png',
      '/assets/aistudio/file_000000006d3082308a93bd6456aa20ab_227aea5f.png',
    ],
    visualKey: 'tee-white',
  },
  {
    id: 'ndw-bucket-01',
    sku: 'NDW-BH-006',
    name: 'NDWANGU 2.5 Kotini Bucket Hat',
    category: 'Bucket Hats',
    priceZar: 249,
    description:
      'Durable breathable cotton twill bucket hat with high-density embroidered NDWANGU Kotini Lifestyle 2.5 logo, breathable eyelets, strong brim stitching, and soft inner band.',
    fabric: 'Breathable Heavy Cotton Twill',
    colorway: 'Black · White · Green · Red',
    colorOptions: ['Black', 'White', 'Italian Green', 'Italian Red'],
    sizes: ['One Size Fits All'],
    stock: 40,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_000000005d388210981506813d6a716c_dd1e35c2.png',
    galleryUrls: [
      '/assets/aistudio/file_000000005d388210981506813d6a716c_dd1e35c2.png',
      '/assets/aistudio/file_00000000920881f49312c4ba75393bc4_37fa9c3a.png',
    ],
    visualKey: 'bucket-black',
  },
  {
    id: 'ndw-cap-01',
    sku: 'NDW-CP-007',
    name: 'NDWANGU 2.5 Classic Embroidered Cap',
    category: 'Caps',
    priceZar: 249,
    description:
      'Structured 6-panel cap featuring front Kotini Lifestyle 2.5 crest embroidery, rear NDWANGU 2.5 stitching, and antique brass adjustable buckle strap.',
    fabric: '100% Brushed Cotton Twill',
    colorway: 'Black · White · Green · Red',
    colorOptions: ['Black', 'White', 'Italian Green', 'Italian Red'],
    sizes: ['One Size'],
    stock: 44,
    isNewArrival: false,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/file_00000000a91081f487a3797cdd7b8a48_14e7464c.png',
    visualKey: 'cap-black',
  },
  {
    id: 'ndw-cap-02',
    sku: 'NDW-CP-008',
    name: 'NDWANGU 2.5 Sewing Crest Snapback',
    category: 'Caps',
    priceZar: 249,
    description:
      'Matte black structured snapback cap showcasing the bold front sewing-machine tricolore crest and curved NDWANGU 2.5 rear lettering.',
    fabric: 'Heavyweight Structured Cotton Twill',
    colorway: 'Jet Black / Tricolore Crest',
    colorOptions: ['Black'],
    sizes: ['One Size'],
    stock: 30,
    isNewArrival: true,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_0000000019a08211be14b45593fa643f_ee17bb6a.png',
    visualKey: 'cap-black',
  },
  {
    id: 'ndw-cap-03',
    sku: 'NDW-CP-009',
    name: 'NDWANGU 2.5 White 5-Panel Cap',
    category: 'Caps',
    priceZar: 249,
    description:
      'Crisp chalk white 5-panel camp cap with metal air eyelets and circular NDWANGU 2.5 sewing-machine patch.',
    fabric: '100% Crisp Cotton Canvas',
    colorway: 'Chalk White / Tricolore Crest',
    colorOptions: ['White'],
    sizes: ['One Size'],
    stock: 8,
    isNewArrival: true,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_00000000d6f88210ade58f95492455ce_6bd2d4f6.png',
    visualKey: 'cap-red',
  },
  {
    id: 'ndw-track-01',
    sku: 'NDW-TR-010',
    name: 'NDWANGU 2.5 Kotini Full Tracksuit',
    category: 'Tracksuits',
    priceZar: 700,
    compareAtZar: 890,
    description:
      'Full two-piece zip jacket and matching tapered tracksuit bottoms with twin sleeve piping and signature NDWANGU 2.5 chest crest.',
    fabric: 'Midweight Fleece & Technical Knit',
    colorway: 'Black · Grey · Navy · Cream · Green',
    colorOptions: ['Black', 'Grey', 'Navy', 'Cream', 'Italian Green'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    stock: 20,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/dd6a8a6f3a58e2977ee1761cf3bf274e2bb4471cd1694b0ecae1c7e74d07fb8d_fe9ed871.png',
    visualKey: 'tracksuit-black',
  },
  {
    id: 'ndw-track-02',
    sku: 'NDW-TR-011',
    name: 'NDWANGU 2.5 Culture Track Jacket & Cargo Set',
    category: 'Tracksuits',
    priceZar: 850,
    description:
      'Premium tailored track jacket with white piping, tricolore ribbed cuffs, and matching cargo joggers from the Culture × Style × Forever collection.',
    fabric: 'Structured Cotton-Nylon Blend',
    colorway: 'Obsidian Black / Chalk Piping / Tricolore Rib',
    colorOptions: ['Obsidian Black'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    stock: 16,
    isNewArrival: true,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_000000006d3082308a93bd6456aa20ab_227aea5f.png',
    visualKey: 'tracksuit-nylon',
  },
  {
    id: 'ndw-tee-03',
    sku: 'NDW-TS-012',
    name: 'Stozman 2.5 STZ Oversized Tee & Bucket Set',
    category: 'T-Shirts',
    priceZar: 499,
    description:
      'Built Different. Made 2.5. Heavyweight washed black STZ 2.5 boxy tee with vertical back spine print, paired cleanly with earth-tone or black bucket options.',
    fabric: '280gsm Heavy Washed Cotton',
    colorway: 'Black / Tan · Tan / Black · Black / Black',
    colorOptions: ['Black/Tan', 'Tan/Black', 'Black/Black'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    stock: 22,
    isNewArrival: true,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_000000000fec71fd97665cee444b53c1_06530657.png',
    visualKey: 'tee-black',
  },
  {
    id: 'ndw-tee-04',
    sku: 'NDW-TS-013',
    name: 'Stoz Creative Moonlit Tree Graphic Tee',
    category: 'T-Shirts',
    priceZar: 350,
    description:
      'Washed black heavyweight streetwear T-shirt featuring detailed monochrome landscape illustration, chest crown emblem, and bold red sleeve typography.',
    fabric: '100% Washed Heavy Jersey',
    colorway: 'Washed Black / White / Red',
    colorOptions: ['Washed Black'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    stock: 19,
    isNewArrival: false,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_00000000960482109e62c7c5fa692057_590cf3df.png',
    visualKey: 'tee-black',
  },
  {
    id: 'ndw-tee-05',
    sku: 'NDW-TS-014',
    name: 'Stoz Creative Rider Back-Print Tee',
    category: 'T-Shirts',
    priceZar: 350,
    description:
      'Full-back graphic art streetwear tee from Stoz Creative × NDWANGU 2.5, cut with a relaxed drop shoulder.',
    fabric: '100% Washed Heavy Jersey',
    colorway: 'Washed Black / Multi Artwork',
    colorOptions: ['Washed Black'],
    sizes: ['S', 'M', 'L', 'XL', '2XL'],
    stock: 17,
    isNewArrival: false,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_00000000e9cc8211923370ff1391bfcf_e2feb277.png',
    visualKey: 'tee-black',
  },
  {
    id: 'ndw-bucket-02',
    sku: 'NDW-BH-015',
    name: 'Stozman 2.5 S 2.5 Embroidered Bucket Hat',
    category: 'Bucket Hats',
    priceZar: 180,
    description:
      'Clean embroidered S 2.5 Kotini bucket hat crafted for everyday South African street wear.',
    fabric: '100% Brushed Cotton Canvas',
    colorway: 'Black · Khaki Tan',
    colorOptions: ['Black/Tan', 'Tan/Black', 'Black/Black'],
    sizes: ['One Size'],
    stock: 28,
    isNewArrival: false,
    isBestSeller: false,
    imageUrl: '/assets/aistudio/file_000000000fec71fd97665cee444b53c1_06530657.png',
    visualKey: 'bucket-white',
  },
  {
    id: 'ndw-acc-01',
    sku: 'NDW-AC-016',
    name: 'NDWANGU 2.5 Side Bag, Duffel & Socks Bundle',
    category: 'Accessories',
    priceZar: 450,
    description:
      'Complete Kotini accessories set featuring the embroidered crossbody side bag, travel duffel, and tricolore crew socks.',
    fabric: 'Ballistic Nylon & Combed Cotton Socks',
    colorway: 'Obsidian Black / Kotini Crest',
    colorOptions: ['Black'],
    sizes: ['One Size'],
    stock: 25,
    isNewArrival: true,
    isBestSeller: true,
    imageUrl: '/assets/aistudio/dd6a8a6f3a58e2977ee1761cf3bf274e2bb4471cd1694b0ecae1c7e74d07fb8d_fe9ed871.png',
    visualKey: 'crossbody',
  },
];

const SEED_ORDER: StoredOrder = {
  id: 'ord-seed-1042',
  orderNumber: 'NDW-2026-1042',
  userId: null,
  createdAt: '2026-11-28T09:15:00.000Z',
  status: 'In Regional Transit',
  waybill: 'TCG-JHB-884210',
  courierPartner: 'The Courier Guy',
  estimatedDelivery: '1–2 Business Days',
  deliveryMethod: 'courier_standard',
  paymentProvider: 'payfast',
  paymentState: 'Prepared (Awaiting Gateway)',
  subtotalZar: 1789,
  discountZar: 0,
  shippingZar: 0,
  totalZar: 1789,
  address: {
    fullName: 'Thabo Mokoena',
    email: 'thabo.sample@kotini.co.za',
    phone: '+27 82 555 0142',
    street: '4542 Jordan Streets',
    suburb: 'Duduza',
    city: 'Nigel',
    province: 'Gauteng',
    postalCode: '1496',
  },
  items: [
    {
      productId: 'ndw-shoe-01',
      name: 'NDWANGU 2.5 Platform Sneaker — Obsidian Red',
      category: 'Shoes',
      size: 'UK 9',
      quantity: 1,
      unitPriceZar: 1290,
      lineTotalZar: 1290,
    },
    {
      productId: 'ndw-hoodie-01',
      name: 'NDWANGU 2.5 Heritage Hoodie',
      category: 'Hoodies',
      size: 'L',
      quantity: 1,
      unitPriceZar: 499,
      lineTotalZar: 499,
    },
  ],
  timeline: [
    { step: 'Order Placed', timestamp: '2026-11-28T09:15:00.000Z', note: 'Order confirmed in ZAR.' },
    { step: 'Packed in Johannesburg', timestamp: '2026-11-28T13:40:00.000Z', note: 'Quality checked & sealed at Duduza / JHB hub.' },
    { step: 'Handed to Courier', timestamp: '2026-11-29T08:10:00.000Z', note: 'Collected by The Courier Guy.' },
    { step: 'In Regional Transit', timestamp: '2026-11-30T06:30:00.000Z', note: 'Departed Gauteng sorting hub.' },
    { step: 'Out for Delivery', timestamp: null, note: 'Pending local driver dispatch.' },
    { step: 'Delivered', timestamp: null, note: 'Awaiting signature at destination.' },
  ],
};

const SEED_REVIEWS: StoredReview[] = [
  {
    id: 'rev-seed-1',
    productId: 'ndw-hoodie-01',
    authorName: 'Kagiso M.',
    rating: 5,
    title: 'Heavy fleece and clean crest embroidery',
    comment: 'Ordered the black hoodie in Large to Sandton. Warm inside, solid cuffs, and the Italian green and red crest stands out cleanly.',
    sizePurchased: 'L',
    verifiedCustomer: true,
    createdAt: '2026-11-24T11:20:00.000Z',
  },
  {
    id: 'rev-seed-2',
    productId: 'ndw-hoodie-01',
    authorName: 'Zanele N.',
    rating: 5,
    title: 'Delivered fast to Durban',
    comment: 'Arrived in 2 days with The Courier Guy. True to the SA size chart and super comfortable for evening wear.',
    sizePurchased: 'M',
    verifiedCustomer: true,
    createdAt: '2026-11-26T15:45:00.000Z',
  },
  {
    id: 'rev-seed-3',
    productId: 'ndw-shoe-01',
    authorName: 'Siyabonga K.',
    rating: 5,
    title: 'Walk Different — solid platform sole',
    comment: 'Comfortable all day and the knit upper breathes well. UK 9 fits true to size.',
    sizePurchased: 'UK 9',
    verifiedCustomer: true,
    createdAt: '2026-11-27T09:10:00.000Z',
  },
];

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = {
      catalogVersion: CATALOG_VERSION,
      adminPasscodeHash: null,
      adminPasscodeSalt: null,
      products: INITIAL_PRODUCTS,
      users: [],
      orders: [SEED_ORDER],
      newsletterSubscribers: [],
      reviews: SEED_REVIEWS,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    const needsCatalogUpgrade = parsed.catalogVersion !== CATALOG_VERSION;
    const store: StoreData = {
      catalogVersion: CATALOG_VERSION,
      adminPasscodeHash: parsed.adminPasscodeHash ?? null,
      adminPasscodeSalt: parsed.adminPasscodeSalt ?? null,
      products: needsCatalogUpgrade || !Array.isArray(parsed.products) || parsed.products.length === 0
        ? INITIAL_PRODUCTS
        : parsed.products,
      users: Array.isArray(parsed.users)
        ? parsed.users.map((u) => ({
            ...u,
            kotiniPoints: typeof u.kotiniPoints === 'number' ? u.kotiniPoints : 25,
            lifetimePoints: typeof u.lifetimePoints === 'number' ? u.lifetimePoints : 25,
            pointsHistory: Array.isArray(u.pointsHistory)
              ? u.pointsHistory
              : [
                  {
                    id: `pts_welcome_${u.id}`,
                    type: 'bonus' as const,
                    points: 25,
                    description: 'Welcome bonus for joining NDWANGU 2.5',
                    createdAt: u.createdAt || new Date().toISOString(),
                  },
                ],
            vouchers: Array.isArray(u.vouchers) ? u.vouchers : [],
          }))
        : [],
      orders: needsCatalogUpgrade
        ? [SEED_ORDER, ...(Array.isArray(parsed.orders) ? parsed.orders.filter((o) => o.id !== 'ord-seed-1042') : [])]
        : Array.isArray(parsed.orders)
        ? parsed.orders
        : [SEED_ORDER],
      newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers) ? parsed.newsletterSubscribers : [],
      reviews: Array.isArray(parsed.reviews) && parsed.reviews.length > 0 ? parsed.reviews : SEED_REVIEWS,
    };
    if (needsCatalogUpgrade || !Array.isArray(parsed.reviews) || parsed.reviews.length === 0) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
    }
    return store;
  } catch {
    const fallback: StoreData = {
      catalogVersion: CATALOG_VERSION,
      adminPasscodeHash: null,
      adminPasscodeSalt: null,
      products: INITIAL_PRODUCTS,
      users: [],
      orders: [SEED_ORDER],
      newsletterSubscribers: [],
      reviews: SEED_REVIEWS,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function hashSecret(plain: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifySecret(plain: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(plain, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email?: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24,
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function extractBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireCustomerAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token || token.role !== 'customer') {
    res.status(401).json({ error: 'Customer authentication required.' });
    return;
  }
  req.auth = token;
  next();
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token || token.role !== 'admin') {
    res.status(403).json({ error: 'Admin authentication required.' });
    return;
  }
  req.auth = token;
  next();
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    province: u.province,
    city: u.city,
    street: u.street,
    suburb: u.suburb,
    postalCode: u.postalCode,
    kotiniPoints: typeof u.kotiniPoints === 'number' ? u.kotiniPoints : 0,
    lifetimePoints: typeof u.lifetimePoints === 'number' ? u.lifetimePoints : 0,
    pointsHistory: Array.isArray(u.pointsHistory) ? u.pointsHistory : [],
    vouchers: Array.isArray(u.vouchers) ? u.vouchers : [],
    createdAt: u.createdAt,
  };
}

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function computeShipping(subtotalZar: number, deliveryMethod: string): { shippingZar: number; courierPartner: string; eta: string } {
  if (deliveryMethod === 'pargo_pickup') {
    return { shippingZar: subtotalZar >= 1000 ? 0 : 75, courierPartner: 'Pargo Pickup Network', eta: '2–3 Business Days' };
  }
  if (deliveryMethod === 'courier_express') {
    return { shippingZar: 165, courierPartner: 'The Courier Guy Overnight', eta: 'Next Business Day (Main Centres)' };
  }
  return { shippingZar: subtotalZar >= 1000 ? 0 : 99, courierPartner: 'The Courier Guy', eta: '2–4 Business Days Nationwide' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Ensure initial store exists
  ensureStore();

  // --- Public Catalog ---
  app.get('/api/products', (_req, res) => {
    const store = ensureStore();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ products: store.products });
  });

  app.get('/api/products/:id', (req, res) => {
    const productId = sanitizeString(req.params.id, 60);
    const store = ensureStore();
    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ product });
  });

  app.get('/api/products/:id/reviews', (req, res) => {
    const productId = sanitizeString(req.params.id, 60);
    const store = ensureStore();
    const list = (store.reviews || [])
      .filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const totalReviews = list.length;
    const averageRating =
      totalReviews > 0
        ? Math.round((list.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10
        : 0;
    res.json({ reviews: list, averageRating, totalReviews });
  });

  app.post('/api/products/:id/reviews', (req, res) => {
    const productId = sanitizeString(req.params.id, 60);
    const store = ensureStore();
    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const auth = extractBearer(req);
    const ratingNum = Number(req.body?.rating);
    const rating = Number.isInteger(ratingNum) ? Math.min(5, Math.max(1, ratingNum)) : 0;
    const authorName = sanitizeString(req.body?.authorName, 60);
    const title = sanitizeString(req.body?.title, 80);
    const comment = sanitizeString(req.body?.comment, 600);
    const sizePurchased = sanitizeString(req.body?.sizePurchased, 20);

    if (rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Please select a rating between 1 and 5 stars.' });
      return;
    }
    if (authorName.length < 2) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (comment.length < 5) {
      res.status(400).json({ error: 'Please write a short review (at least 5 characters).' });
      return;
    }

    const newReview: StoredReview = {
      id: `rev_${crypto.randomUUID().slice(0, 8)}`,
      productId,
      authorName,
      rating,
      title: title || `${rating}-Star Review`,
      comment,
      sizePurchased: sizePurchased || undefined,
      verifiedCustomer: auth?.role === 'customer',
      createdAt: new Date().toISOString(),
    };

    const existing = store.reviews || [];
    existing.unshift(newReview);
    store.reviews = existing;
    saveStore(store);

    const productReviews = existing.filter((r) => r.productId === productId);
    const averageRating =
      Math.round((productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length) * 10) / 10;

    res.status(201).json({
      review: newReview,
      averageRating,
      totalReviews: productReviews.length,
    });
  });

  // --- Payment Gateway Readiness ---
  app.get('/api/payments/gateways', (_req, res) => {
    res.json({
      currency: 'ZAR',
      gateways: [
        {
          id: 'payfast',
          name: 'PayFast South Africa',
          methods: 'Visa / Mastercard · Instant EFT · SnapScan · Mobicred',
          configured: Boolean(process.env.PAYFAST_MERCHANT_ID && process.env.PAYFAST_MERCHANT_KEY),
          mode: process.env.PAYFAST_MERCHANT_ID ? 'live_env_ready' : 'sandbox_prepared',
        },
        {
          id: 'ozow',
          name: 'Ozow Instant EFT',
          methods: 'FNB · Standard Bank · Absa · Capitec · Nedbank',
          configured: Boolean(process.env.OZOW_SITE_CODE && process.env.OZOW_API_KEY),
          mode: process.env.OZOW_SITE_CODE ? 'live_env_ready' : 'sandbox_prepared',
        },
        {
          id: 'yoco',
          name: 'Yoco Online Checkout',
          methods: 'Card · Apple Pay · Samsung Pay',
          configured: Boolean(process.env.YOCO_SECRET_KEY),
          mode: process.env.YOCO_SECRET_KEY ? 'live_env_ready' : 'sandbox_prepared',
        },
        {
          id: 'cod',
          name: 'Cash on Delivery (SA Metro)',
          methods: 'Pay courier on parcel handoff (Johannesburg, Pretoria, Cape Town, Durban)',
          configured: true,
          mode: 'live_env_ready',
        },
      ],
    });
  });

  // --- Customer Auth ---
  app.post('/api/auth/register', (req, res) => {
    const fullName = sanitizeString(req.body?.fullName, 100);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const phone = sanitizeString(req.body?.phone, 30);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const province = sanitizeString(req.body?.province, 40) || 'Gauteng';
    const city = sanitizeString(req.body?.city, 60) || 'Johannesburg';

    if (fullName.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Provide a valid full name, email address, and password (min 6 characters).' });
      return;
    }

    const store = ensureStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const { salt, hash } = hashSecret(password);
    const nowIso = new Date().toISOString();
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      email,
      phone: phone || '+27 ',
      province,
      city,
      street: '',
      suburb: '',
      postalCode: '',
      kotiniPoints: 25,
      lifetimePoints: 25,
      pointsHistory: [
        {
          id: `pts_${crypto.randomUUID().slice(0, 8)}`,
          type: 'bonus',
          points: 25,
          description: 'Welcome bonus for joining NDWANGU 2.5',
          createdAt: nowIso,
        },
      ],
      vouchers: [],
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: nowIso,
    };

    store.users.push(newUser);
    saveStore(store);

    const token = signToken({ sub: newUser.id, role: 'customer', email: newUser.email });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const store = ensureStore();
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifySecret(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({ sub: user.id, role: 'customer', email: user.email });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/profile', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/profile', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const fullName = sanitizeString(req.body?.fullName, 100);
    const phone = sanitizeString(req.body?.phone, 30);
    const province = sanitizeString(req.body?.province, 40);
    const city = sanitizeString(req.body?.city, 60);
    const street = sanitizeString(req.body?.street, 140);
    const suburb = sanitizeString(req.body?.suburb, 80);
    const postalCode = sanitizeString(req.body?.postalCode, 10);

    if (fullName.length >= 2) user.fullName = fullName;
    if (phone) user.phone = phone;
    if (province) user.province = province;
    if (city) user.city = city;
    if (typeof req.body?.street === 'string') user.street = street;
    if (typeof req.body?.suburb === 'string') user.suburb = suburb;
    if (typeof req.body?.postalCode === 'string') user.postalCode = postalCode;

    saveStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  // --- Kotini Points Loyalty Redemption & Promo Validation ---
  app.post('/api/loyalty/redeem', requireCustomerAuth, (req: AuthedRequest, res) => {
    const tierId = sanitizeString(req.body?.tierId, 24);
    const tier = LOYALTY_TIERS.find((t) => t.id === tierId);
    if (!tier) {
      res.status(400).json({ error: 'Invalid loyalty reward tier selected.' });
      return;
    }

    const store = ensureStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Customer profile not found.' });
      return;
    }

    if ((user.kotiniPoints || 0) < tier.pointsRequired) {
      res.status(400).json({
        error: `You need ${tier.pointsRequired - (user.kotiniPoints || 0)} more Kotini Points to unlock this reward.`,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const voucherCode = `${tier.prefix}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const voucher: LoyaltyVoucher = {
      code: voucherCode,
      label: tier.label,
      discountZar: tier.discountZar,
      pointsSpent: tier.pointsRequired,
      redeemedAt: nowIso,
      used: false,
    };

    user.kotiniPoints -= tier.pointsRequired;
    user.vouchers = [voucher, ...(user.vouchers || [])];
    user.pointsHistory = [
      {
        id: `pts_${crypto.randomUUID().slice(0, 8)}`,
        type: 'redeemed' as const,
        points: -tier.pointsRequired,
        description: `Redeemed ${tier.label} (${voucherCode})`,
        createdAt: nowIso,
      },
      ...(user.pointsHistory || []),
    ].slice(0, 30);

    saveStore(store);
    res.status(201).json({ user: sanitizeUser(user), voucher });
  });

  app.post('/api/promo/validate', (req, res) => {
    const code = sanitizeString(req.body?.code, 30).toUpperCase();
    const subtotalZar = Math.max(0, Number(req.body?.subtotalZar) || 0);

    if (!code) {
      res.status(400).json({ error: 'Enter a promo or Kotini reward code.' });
      return;
    }

    if (code === 'KOTINI10') {
      res.json({
        valid: true,
        code: 'KOTINI10',
        type: 'percent',
        discountZar: Math.round(subtotalZar * 0.1),
        message: 'KOTINI10 applied — 10% off your order.',
      });
      return;
    }

    const auth = extractBearer(req);
    const store = ensureStore();
    for (const u of store.users) {
      const voucher = (u.vouchers || []).find((v) => v.code.toUpperCase() === code && !v.used);
      if (voucher) {
        if (auth && auth.role === 'customer' && u.id !== auth.sub) {
          continue;
        }
        const discountZar = Math.min(subtotalZar, voucher.discountZar);
        res.json({
          valid: true,
          code: voucher.code,
          type: 'voucher',
          discountZar,
          message: `${voucher.label} applied (-R ${discountZar}).`,
        });
        return;
      }
    }

    res.status(404).json({ error: 'Code not recognized or already redeemed. Try KOTINI10 for 10% off.' });
  });

  // --- Orders & Tracking ---
  app.get('/api/orders', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const orders = store.orders
      .filter((o) => o.userId === req.auth?.sub || (req.auth?.email && o.address.email.toLowerCase() === req.auth.email))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ orders });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const orderNumber = sanitizeString(req.params.orderNumber, 40).toUpperCase();
    const store = ensureStore();
    const order = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order reference not found. Check your NDW-2026-XXXX number.' });
      return;
    }

    // Return sanitized parcel tracking details without exposing street address/phone publicly
    res.json({
      tracking: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        status: order.status,
        waybill: order.waybill,
        courierPartner: order.courierPartner,
        estimatedDelivery: order.estimatedDelivery,
        deliveryMethod: order.deliveryMethod,
        paymentProvider: order.paymentProvider,
        paymentState: order.paymentState,
        city: order.address.city,
        province: order.address.province,
        subtotalZar: order.subtotalZar,
        discountZar: order.discountZar,
        shippingZar: order.shippingZar,
        totalZar: order.totalZar,
        items: order.items,
        timeline: order.timeline,
      },
    });
  });

  app.post('/api/orders', (req, res) => {
    const auth = extractBearer(req);
    const itemsInput = Array.isArray(req.body?.items) ? req.body.items : [];
    const addr = req.body?.address ?? {};
    const deliveryMethod = sanitizeString(req.body?.deliveryMethod, 30) || 'courier_standard';
    const paymentProvider = sanitizeString(req.body?.paymentProvider, 20) || 'payfast';
    const promoCode = sanitizeString(req.body?.promoCode, 24).toUpperCase();

    if (itemsInput.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    const fullName = sanitizeString(addr.fullName, 100);
    const email = sanitizeString(addr.email, 120).toLowerCase();
    const phone = sanitizeString(addr.phone, 30);
    const street = sanitizeString(addr.street, 140);
    const suburb = sanitizeString(addr.suburb, 80);
    const city = sanitizeString(addr.city, 60);
    const province = sanitizeString(addr.province, 40) || 'Gauteng';
    const postalCode = sanitizeString(addr.postalCode, 10);

    if (!fullName || !email.includes('@') || !phone || !street || !city || !postalCode) {
      res.status(400).json({ error: 'Please complete all required South African delivery fields.' });
      return;
    }

    const store = ensureStore();
    const resolvedItems: StoredOrder['items'] = [];
    let subtotalZar = 0;

    for (const entry of itemsInput) {
      const productId = sanitizeString(entry?.productId, 60);
      const size = sanitizeString(entry?.size, 20) || 'M';
      const quantity = Math.max(1, Math.min(20, Number(entry?.quantity) || 1));

      const product = store.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: `Product ${productId} is unavailable.` });
        return;
      }
      if (product.stock < quantity) {
        res.status(400).json({ error: `Insufficient stock for ${product.name}. Only ${product.stock} left.` });
        return;
      }

      const lineTotalZar = product.priceZar * quantity;
      subtotalZar += lineTotalZar;
      resolvedItems.push({
        productId: product.id,
        name: product.name,
        category: product.category,
        size,
        quantity,
        unitPriceZar: product.priceZar,
        lineTotalZar,
      });
    }

    // Decrement stock cleanly
    for (const item of resolvedItems) {
      const p = store.products.find((prod) => prod.id === item.productId);
      if (p) p.stock = Math.max(0, p.stock - item.quantity);
    }

    let discountZar = 0;
    let appliedPromoCode: string | undefined;

    if (promoCode === 'KOTINI10') {
      discountZar = Math.round(subtotalZar * 0.1);
      appliedPromoCode = 'KOTINI10';
    } else if (promoCode) {
      for (const u of store.users) {
        const voucher = (u.vouchers || []).find((v) => v.code.toUpperCase() === promoCode && !v.used);
        if (voucher) {
          if (auth?.role === 'customer' && u.id !== auth.sub) continue;
          discountZar = Math.min(subtotalZar, voucher.discountZar);
          appliedPromoCode = voucher.code;
          voucher.used = true;
          break;
        }
      }
    }

    const discountedSubtotal = subtotalZar - discountZar;
    const { shippingZar, courierPartner, eta } = computeShipping(discountedSubtotal, deliveryMethod);
    const totalZar = discountedSubtotal + shippingZar;
    const kotiniPointsEarned = totalZar > 0 ? Math.max(1, Math.floor(totalZar / 10)) : 0;

    const seq = 1043 + store.orders.length;
    const orderNumber = `NDW-2026-${seq}`;
    const waybill = `TCG-SA-${Math.floor(100000 + Math.random() * 899999)}`;
    const nowIso = new Date().toISOString();

    const validProvider =
      paymentProvider === 'ozow' || paymentProvider === 'yoco' || paymentProvider === 'cod'
        ? paymentProvider
        : 'payfast';

    const validDelivery =
      deliveryMethod === 'courier_express' || deliveryMethod === 'pargo_pickup'
        ? deliveryMethod
        : 'courier_standard';

    const newOrder: StoredOrder = {
      id: `ord_${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      userId: auth?.role === 'customer' ? auth.sub : null,
      createdAt: nowIso,
      status: 'Order Placed',
      waybill,
      courierPartner,
      estimatedDelivery: eta,
      deliveryMethod: validDelivery,
      paymentProvider: validProvider,
      paymentState: validProvider === 'cod' ? 'Cash on Delivery Scheduled' : 'Prepared (Awaiting Gateway)',
      subtotalZar,
      discountZar,
      shippingZar,
      totalZar,
      promoCode: appliedPromoCode,
      kotiniPointsEarned,
      address: {
        fullName,
        email,
        phone,
        street,
        suburb,
        city,
        province,
        postalCode,
      },
      items: resolvedItems,
      timeline: ORDER_STEPS.map((step, idx) => ({
        step,
        timestamp: idx === 0 ? nowIso : null,
        note:
          idx === 0
            ? `Order confirmed via ${validProvider.toUpperCase()} (${validProvider === 'cod' ? 'COD' : 'ZAR Gateway Ready'}).`
            : 'Pending studio & courier milestone.',
      })),
    };

    // Credit Kotini Points to the customer account if signed in or matching registered email
    const matchedUser =
      (auth?.role === 'customer' ? store.users.find((u) => u.id === auth.sub) : undefined) ||
      store.users.find((u) => u.email.toLowerCase() === email);

    if (matchedUser && kotiniPointsEarned > 0) {
      matchedUser.kotiniPoints = (matchedUser.kotiniPoints || 0) + kotiniPointsEarned;
      matchedUser.lifetimePoints = (matchedUser.lifetimePoints || 0) + kotiniPointsEarned;
      matchedUser.pointsHistory = [
        {
          id: `pts_${crypto.randomUUID().slice(0, 8)}`,
          type: 'earned' as const,
          points: kotiniPointsEarned,
          description: `Purchase ${orderNumber}`,
          orderNumber,
          createdAt: nowIso,
        },
        ...(matchedUser.pointsHistory || []),
      ].slice(0, 30);
    }

    store.orders.unshift(newOrder);
    saveStore(store);

    res.status(201).json({
      order: newOrder,
      user: matchedUser ? sanitizeUser(matchedUser) : undefined,
    });
  });

  // --- Newsletter Subscription ---
  app.post('/api/newsletter/subscribe', (req, res) => {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailPattern.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const store = ensureStore();
    const list = store.newsletterSubscribers || [];
    if (list.some((entry) => entry.email === email)) {
      res.status(200).json({
        alreadySubscribed: true,
        message: 'You are already subscribed to NDWANGU 2.5 updates.',
      });
      return;
    }

    list.unshift({
      id: `sub_${crypto.randomUUID().slice(0, 8)}`,
      email,
      subscribedAt: new Date().toISOString(),
    });
    store.newsletterSubscribers = list;
    saveStore(store);

    res.status(201).json({
      alreadySubscribed: false,
      message: 'Subscribed! Look out for Season 2.5 drops and exclusive releases.',
    });
  });

  // --- Admin Auth & Operations ---
  app.get('/api/admin/status', (req, res) => {
    const store = ensureStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasConfiguredPasscode = envPasscode.length > 0 || Boolean(store.adminPasscodeHash);
    const token = extractBearer(req);
    res.json({
      hasConfiguredPasscode,
      usingEnvOverride: envPasscode.length > 0,
      authenticated: token?.role === 'admin',
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const store = ensureStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0 || store.adminPasscodeHash) {
      res.status(409).json({ error: 'Admin passcode is already configured. Please sign in.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Choose an admin passcode with at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashSecret(passcode);
    store.adminPasscodeSalt = salt;
    store.adminPasscodeHash = hash;
    saveStore(store);

    const token = signToken({ sub: 'admin', role: 'admin' });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const store = ensureStore();
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (!passcode) {
      res.status(400).json({ error: 'Admin passcode is required.' });
      return;
    }

    if (envPasscode.length > 0) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      const token = signToken({ sub: 'admin', role: 'admin' });
      res.json({ token });
      return;
    }

    if (!store.adminPasscodeHash || !store.adminPasscodeSalt) {
      res.status(400).json({ error: 'No admin passcode has been claimed yet.' });
      return;
    }

    if (!verifySecret(passcode, store.adminPasscodeSalt, store.adminPasscodeHash)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = signToken({ sub: 'admin', role: 'admin' });
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
    const store = ensureStore();
    const totalRevenueZar = store.orders.reduce((sum, o) => sum + o.totalZar, 0);
    const activeOrders = store.orders.filter((o) => o.status !== 'Delivered').length;
    const lowStockCount = store.products.filter((p) => p.stock <= 12).length;
    res.json({
      metrics: {
        totalRevenueZar,
        totalOrders: store.orders.length,
        activeOrders,
        totalProducts: store.products.length,
        lowStockCount,
        registeredCustomers: store.users.length,
      },
      orders: store.orders,
      products: store.products,
    });
  });

  app.patch('/api/admin/orders/:id/status', requireAdminAuth, (req, res) => {
    const orderId = sanitizeString(req.params.id, 60);
    const nextStatus = sanitizeString(req.body?.status, 40) as OrderStatus;
    const stepIndex = ORDER_STEPS.indexOf(nextStatus);
    if (stepIndex === -1) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const store = ensureStore();
    const order = store.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const nowIso = new Date().toISOString();
    order.status = nextStatus;
    order.timeline = ORDER_STEPS.map((step, idx) => {
      const existing = order.timeline.find((t) => t.step === step);
      if (idx <= stepIndex) {
        return {
          step,
          timestamp: existing?.timestamp || nowIso,
          note: existing?.timestamp ? existing.note : `Updated to ${step} by NDWANGU 2.5 Dispatch.`,
        };
      }
      return {
        step,
        timestamp: null,
        note: 'Pending next courier milestone.',
      };
    });

    saveStore(store);
    res.json({ order });
  });

  app.post('/api/admin/products', requireAdminAuth, (req, res) => {
    const name = sanitizeString(req.body?.name, 100);
    const category = sanitizeString(req.body?.category, 40);
    const priceZar = Math.max(50, Math.round(Number(req.body?.priceZar) || 0));
    const stock = Math.max(0, Math.round(Number(req.body?.stock) || 0));
    const colorway = sanitizeString(req.body?.colorway, 80) || 'Obsidian Black / Italian Trim';
    const fabric = sanitizeString(req.body?.fabric, 120) || '100% Combed South African Cotton';
    const description = sanitizeString(req.body?.description, 400) || 'Limited Kotini Lifestyle seasonal release.';
    const isNewArrival = Boolean(req.body?.isNewArrival);
    const isBestSeller = Boolean(req.body?.isBestSeller);

    if (name.length < 3 || !category || priceZar < 50) {
      res.status(400).json({ error: 'Provide a valid product name, category, and ZAR price.' });
      return;
    }

    const visualMap: Record<string, string> = {
      'T-Shirts': 'tee-black',
      Hoodies: 'hoodie-black',
      Tracksuits: 'tracksuit-black',
      Caps: 'cap-black',
      'Bucket Hats': 'bucket-black',
      Shoes: 'shoe-black',
      Accessories: 'crossbody',
    };

    const sizeMap: Record<string, string[]> = {
      'T-Shirts': ['XS', 'S', 'M', 'L', 'XL'],
      Hoodies: ['S', 'M', 'L', 'XL'],
      Tracksuits: ['S', 'M', 'L', 'XL'],
      Caps: ['One Size'],
      'Bucket Hats': ['S/M', 'L/XL'],
      Shoes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'],
      Accessories: ['One Size'],
    };

    const store = ensureStore();
    const newProduct: StoredProduct = {
      id: `ndw-custom-${crypto.randomUUID().slice(0, 6)}`,
      sku: `NDW-${100 + store.products.length}`,
      name,
      category,
      priceZar,
      description,
      fabric,
      colorway,
      sizes: sizeMap[category] || ['S', 'M', 'L', 'XL'],
      stock,
      isNewArrival,
      isBestSeller,
      visualKey: visualMap[category] || 'tee-black',
    };

    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    const id = sanitizeString(req.params.id, 60);
    const store = ensureStore();
    const product = store.products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    if (req.body?.priceZar !== undefined) {
      const nextPrice = Math.max(50, Math.round(Number(req.body.priceZar) || product.priceZar));
      product.priceZar = nextPrice;
    }
    if (req.body?.stock !== undefined) {
      const nextStock = Math.max(0, Math.round(Number(req.body.stock) || 0));
      product.stock = nextStock;
    }
    if (typeof req.body?.isNewArrival === 'boolean') {
      product.isNewArrival = req.body.isNewArrival;
    }
    if (typeof req.body?.isBestSeller === 'boolean') {
      product.isBestSeller = req.body.isBestSeller;
    }

    saveStore(store);
    res.json({ product });
  });

  // Vite dev middleware or static production build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NDWANGU 2.5 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
