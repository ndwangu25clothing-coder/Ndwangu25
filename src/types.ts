export type ScreenId =
  | 'home'
  | 'shop'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'login'
  | 'register'
  | 'orders'
  | 'tracking'
  | 'profile'
  | 'admin';

export type Category =
  | 'All'
  | 'T-Shirts'
  | 'Hoodies'
  | 'Tracksuits'
  | 'Caps'
  | 'Bucket Hats'
  | 'Shoes'
  | 'Accessories';

export type ProductCategory = Exclude<Category, 'All'>;

export type VisualKey =
  | 'tee-white'
  | 'tee-black'
  | 'hoodie-black'
  | 'hoodie-zip'
  | 'tracksuit-black'
  | 'tracksuit-nylon'
  | 'cap-black'
  | 'cap-red'
  | 'bucket-black'
  | 'bucket-white'
  | 'shoe-black'
  | 'shoe-runner'
  | 'crossbody'
  | 'socks';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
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
  visualKey: VisualKey;
}

export interface CartItem {
  productId: string;
  size: string;
  color?: string;
  quantity: number;
}

export type SouthAfricanProvince =
  | 'Gauteng'
  | 'Western Cape'
  | 'KwaZulu-Natal'
  | 'Eastern Cape'
  | 'Free State'
  | 'Limpopo'
  | 'Mpumalanga'
  | 'North West'
  | 'Northern Cape';

export type PaymentProvider = 'payfast' | 'ozow' | 'yoco' | 'cod';

export type DeliveryMethod = 'courier_standard' | 'courier_express' | 'pargo_pickup';

export type OrderStatus =
  | 'Order Placed'
  | 'Packed in Johannesburg'
  | 'Handed to Courier'
  | 'In Regional Transit'
  | 'Out for Delivery'
  | 'Delivered';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  category: ProductCategory;
  size: string;
  quantity: number;
  unitPriceZar: number;
  lineTotalZar: number;
}

export interface LoyaltyTransaction {
  id: string;
  type: 'bonus' | 'earned' | 'redeemed';
  points: number;
  description: string;
  orderNumber?: string;
  createdAt: string;
}

export interface LoyaltyVoucher {
  code: string;
  label: string;
  discountZar: number;
  pointsSpent: number;
  redeemedAt: string;
  used: boolean;
}

export interface DeliveryAddress {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  suburb: string;
  city: string;
  province: SouthAfricanProvince;
  postalCode: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  createdAt: string;
  status: OrderStatus;
  waybill: string;
  courierPartner: string;
  estimatedDelivery: string;
  deliveryMethod: DeliveryMethod;
  paymentProvider: PaymentProvider;
  paymentState: 'Prepared (Awaiting Gateway)' | 'Cash on Delivery Scheduled';
  subtotalZar: number;
  discountZar: number;
  shippingZar: number;
  totalZar: number;
  promoCode?: string;
  kotiniPointsEarned?: number;
  address: DeliveryAddress;
  items: OrderItemSnapshot[];
  timeline: Array<{
    step: OrderStatus;
    timestamp: string | null;
    note: string;
  }>;
}

export interface PublicTrackingResult {
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  waybill: string;
  courierPartner: string;
  estimatedDelivery: string;
  deliveryMethod: DeliveryMethod;
  paymentProvider: PaymentProvider;
  paymentState: string;
  city: string;
  province: SouthAfricanProvince;
  subtotalZar: number;
  discountZar: number;
  shippingZar: number;
  totalZar: number;
  items: OrderItemSnapshot[];
  timeline: Array<{
    step: OrderStatus;
    timestamp: string | null;
    note: string;
  }>;
}

export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  province: SouthAfricanProvince;
  city: string;
  street: string;
  suburb: string;
  postalCode: string;
  kotiniPoints: number;
  lifetimePoints: number;
  pointsHistory: LoyaltyTransaction[];
  vouchers: LoyaltyVoucher[];
  createdAt: string;
}

export interface PaymentGatewayStatus {
  id: PaymentProvider;
  name: string;
  methods: string;
  configured: boolean;
  mode: 'live_env_ready' | 'sandbox_prepared';
}

export interface ProductReview {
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
