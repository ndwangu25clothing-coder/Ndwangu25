import React, { useCallback, useEffect, useState } from 'react';
import { Home, Package, Search, ShoppingBag, Store, User } from 'lucide-react';
import type {
  CartItem,
  Category,
  CustomerUser,
  Order,
  PaymentGatewayStatus,
  Product,
  ScreenId,
} from './types';
import { HomeScreen } from './screens/HomeScreen';
import { ShopScreen } from './screens/ShopScreen';
import { ProductDetailScreen } from './screens/ProductDetailScreen';
import { CartScreen } from './screens/CartScreen';
import { CheckoutScreen } from './screens/CheckoutScreen';
import { CustomerLoginScreen, CustomerRegisterScreen } from './screens/AuthScreens';
import { MyOrdersScreen, OrderTrackingScreen } from './screens/OrdersAndTrackingScreens';
import { ProfileScreen } from './screens/ProfileScreen';
import { AdminScreen } from './screens/AdminScreen';
import { TricoloreBar } from './components/BrandMark';
import { NewsletterSignup } from './components/NewsletterSignup';
import { FooterFaq } from './components/FooterFaq';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import {
  BRAND_THEME_BACKGROUND,
  BUSINESS_INFO,
  OFFICIAL_LOGO_IMAGE,
} from './utils/format';
import { googleLogout, googleSignIn, initAuth } from './utils/googleContacts';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [gateways, setGateways] = useState<PaymentGatewayStatus[]>([]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscountZar, setPromoDiscountZar] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Auth tokens kept strictly in React memory (never localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Google Contacts OAuth token kept strictly in React memory
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [googleConnecting, setGoogleConnecting] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [trackingOrderNumber, setTrackingOrderNumber] = useState<string | null>('NDW-2026-1042');
  const [bagToast, setBagToast] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchGateways = useCallback(async () => {
    try {
      const res = await fetch('/api/payments/gateways');
      if (res.ok) {
        const data = await res.json();
        setGateways(data.gateways || []);
      }
    } catch {
      // Fallback handled cleanly
    }
  }, []);

  const fetchCustomerOrders = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchGateways();
  }, [fetchProducts, fetchGateways]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (fbUser, token) => {
        setGoogleToken(token);
        setGoogleEmail(fbUser.email);
      },
      () => {
        setGoogleToken(null);
      }
    );
    return unsubscribe;
  }, []);

  const handleGoogleConnect = useCallback(async () => {
    setGoogleAuthError(null);
    setGoogleConnecting(true);
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleToken(accessToken);
      setGoogleEmail(user.email);
    } catch (err) {
      setGoogleAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
    } finally {
      setGoogleConnecting(false);
    }
  }, []);

  const handleGoogleDisconnect = useCallback(async () => {
    await googleLogout();
    setGoogleToken(null);
    setGoogleEmail(null);
  }, []);

  const handleGoogleTokenExpired = useCallback(() => {
    setGoogleToken(null);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [screen]);

  const navigate = (nextScreen: ScreenId) => {
    setScreen(nextScreen);
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setScreen('product');
  };

  const addToCart = (product: Product, size?: string, qty = 1, color?: string) => {
    const chosenSize = size || product.sizes[0] || 'M';
    const chosenColor = color || product.colorOptions?.[0];
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.productId === product.id && i.size === chosenSize && i.color === chosenColor
      );
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.size === chosenSize && i.color === chosenColor
            ? { ...i, quantity: Math.min(product.stock, i.quantity + qty) }
            : i
        );
      }
      return [...prev, { productId: product.id, size: chosenSize, color: chosenColor, quantity: qty }];
    });
    setBagToast(`${product.name} (${chosenSize}) added to bag`);
    setTimeout(() => setBagToast(null), 2600);
  };

  const handleBuyNow = (product: Product, size: string, qty: number, color?: string) => {
    addToCart(product, size, qty, color);
    setScreen('checkout');
  };

  const handleUpdateCartQuantity = (productId: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.size !== size) return item;
          const nextQty = item.quantity + delta;
          return nextQty <= 0 ? null : { ...item, quantity: nextQty };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const handleRemoveCartItem = (productId: string, size: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.size === size)));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleCustomerAuthSuccess = (token: string, user: CustomerUser) => {
    setCustomerToken(token);
    setCustomerUser(user);
    fetchCustomerOrders(token);
    setScreen('profile');
  };

  const handleCustomerLogout = () => {
    setCustomerToken(null);
    setCustomerUser(null);
    setOrders([]);
    setScreen('home');
  };

  const handleApplyPromoCode = (code: string, fixedDiscountZar = 0) => {
    setPromoCode(code);
    setPromoDiscountZar(fixedDiscountZar);
  };

  const handleApplyRewardCode = (code: string) => {
    const voucher = customerUser?.vouchers?.find((v) => v.code === code && !v.used);
    setPromoCode(code);
    setPromoDiscountZar(voucher ? voucher.discountZar : 0);
    setBagToast(`Kotini reward ${code} ready for checkout`);
    setTimeout(() => setBagToast(null), 2600);
    setScreen(cart.length > 0 ? 'cart' : 'shop');
  };

  const handleOrderCreated = (order: Order, updatedUser?: CustomerUser) => {
    setCart([]);
    setPromoCode('');
    setPromoDiscountZar(0);
    setOrders((prev) => [order, ...prev]);
    if (updatedUser) {
      setCustomerUser(updatedUser);
    }
    setTrackingOrderNumber(order.orderNumber);
    fetchProducts();
    setScreen('tracking');
  };

  const handleTrackOrder = (orderNumber: string) => {
    setTrackingOrderNumber(orderNumber);
    setScreen('tracking');
  };

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      className="min-h-screen flex flex-col bg-[#0A0A0B] text-[#0A0A0B] bg-fixed bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(10,10,11,0.34) 0%, rgba(10,10,11,0.52) 100%), url('${BRAND_THEME_BACKGROUND}')`,
      }}
    >
      {/* Desktop & Mobile Top Navigation — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 h-[52px] md:h-16 bg-[#0A0A0B]/92 backdrop-blur-md border-b border-zinc-800 text-white">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark + Official Logo Crest */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-2.5 font-display text-xl md:text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#008C45]"
          >
            <img
              src={OFFICIAL_LOGO_IMAGE}
              alt="NDWANGU 2.5 Logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover bg-black border border-zinc-700 shrink-0"
            />
            <span>NDWANGU 2.5</span>
          </button>

          {/* Zone 2: 5 concise single-line text links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => navigate('home')}
              className={`whitespace-nowrap shrink-0 hover:text-white transition-colors ${
                screen === 'home' ? 'text-white underline underline-offset-8 decoration-[#008C45] decoration-2' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className={`whitespace-nowrap shrink-0 hover:text-white transition-colors ${
                screen === 'shop' || screen === 'product'
                  ? 'text-white underline underline-offset-8 decoration-[#008C45] decoration-2'
                  : ''
              }`}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => navigate('tracking')}
              className={`whitespace-nowrap shrink-0 hover:text-white transition-colors ${
                screen === 'tracking' || screen === 'orders'
                  ? 'text-white underline underline-offset-8 decoration-[#008C45] decoration-2'
                  : ''
              }`}
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => navigate(customerUser ? 'profile' : 'login')}
              className={`whitespace-nowrap shrink-0 hover:text-white transition-colors ${
                screen === 'profile' || screen === 'login' || screen === 'register'
                  ? 'text-white underline underline-offset-8 decoration-[#008C45] decoration-2'
                  : ''
              }`}
            >
              {customerUser ? 'Profile' : 'Account'}
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`whitespace-nowrap shrink-0 hover:text-white transition-colors ${
                screen === 'admin' ? 'text-white underline underline-offset-8 decoration-[#CD212A] decoration-2' : ''
              }`}
            >
              Admin
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0 flex items-center">
            <button
              type="button"
              onClick={() => navigate('cart')}
              className="min-h-[40px] md:min-h-[42px] px-4 py-2 inline-flex items-center gap-2 rounded-lg bg-[#008C45] text-white text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#007338] transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="font-mono-num">Bag ({totalBagCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content — Framed on chalk surface so NDWANGU 2.5 dark theme frames every screen with crisp readability */}
      <main className="flex-1 w-[calc(100%-1rem)] sm:w-[calc(100%-2.5rem)] max-w-7xl mx-auto my-3 sm:my-6 px-4 sm:px-8 pt-5 sm:pt-8 pb-10 mb-20 md:mb-8 bg-[#FAFAFA]/96 backdrop-blur-xs rounded-2xl sm:rounded-3xl border border-white/15 shadow-2xl">
        {loadingProducts && screen === 'home' ? (
          <div className="py-20 text-center text-sm text-zinc-500">Loading NDWANGU 2.5 collection...</div>
        ) : null}

        {screen === 'home' && (
          <HomeScreen
            products={products}
            wishlist={wishlist}
            onNavigate={navigate}
            onSelectCategory={setSelectedCategory}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={(p) => addToCart(p)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {screen === 'shop' && (
          <ShopScreen
            products={products}
            selectedCategory={selectedCategory}
            wishlist={wishlist}
            onSelectCategory={setSelectedCategory}
            onSelectProduct={handleSelectProduct}
            onQuickAdd={(p) => addToCart(p)}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {screen === 'product' && (
          <ProductDetailScreen
            product={selectedProduct}
            allProducts={products}
            isWishlisted={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
            user={customerUser}
            authToken={customerToken}
            onBackToShop={() => navigate('shop')}
            onSelectProduct={handleSelectProduct}
            onAddToCart={addToCart}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={navigate}
          />
        )}

        {screen === 'cart' && (
          <CartScreen
            cart={cart}
            products={products}
            promoCode={promoCode}
            promoDiscountZar={promoDiscountZar}
            user={customerUser}
            authToken={customerToken}
            onApplyPromoCode={handleApplyPromoCode}
            onUpdateQuantity={handleUpdateCartQuantity}
            onRemoveItem={handleRemoveCartItem}
            onNavigate={navigate}
          />
        )}

        {screen === 'checkout' && (
          <CheckoutScreen
            cart={cart}
            products={products}
            promoCode={promoCode}
            promoDiscountZar={promoDiscountZar}
            user={customerUser}
            authToken={customerToken}
            gateways={gateways}
            googleToken={googleToken}
            googleEmail={googleEmail}
            googleConnecting={googleConnecting}
            googleAuthError={googleAuthError}
            onConnectGoogle={handleGoogleConnect}
            onDisconnectGoogle={handleGoogleDisconnect}
            onGoogleTokenExpired={handleGoogleTokenExpired}
            onOrderCreated={handleOrderCreated}
            onNavigate={navigate}
          />
        )}

        {screen === 'login' && (
          <CustomerLoginScreen onSuccess={handleCustomerAuthSuccess} onNavigate={navigate} />
        )}

        {screen === 'register' && (
          <CustomerRegisterScreen
            googleToken={googleToken}
            googleEmail={googleEmail}
            googleConnecting={googleConnecting}
            googleAuthError={googleAuthError}
            onConnectGoogle={handleGoogleConnect}
            onDisconnectGoogle={handleGoogleDisconnect}
            onGoogleTokenExpired={handleGoogleTokenExpired}
            onSuccess={handleCustomerAuthSuccess}
            onNavigate={navigate}
          />
        )}

        {screen === 'orders' && (
          <MyOrdersScreen
            user={customerUser}
            orders={orders}
            onTrackOrder={handleTrackOrder}
            onNavigate={navigate}
          />
        )}

        {screen === 'tracking' && (
          <OrderTrackingScreen
            initialOrderNumber={trackingOrderNumber}
            onNavigate={navigate}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            user={customerUser}
            authToken={customerToken}
            wishlist={wishlist}
            products={products}
            googleToken={googleToken}
            googleEmail={googleEmail}
            googleConnecting={googleConnecting}
            googleAuthError={googleAuthError}
            onConnectGoogle={handleGoogleConnect}
            onDisconnectGoogle={handleGoogleDisconnect}
            onGoogleTokenExpired={handleGoogleTokenExpired}
            onProfileUpdated={setCustomerUser}
            onApplyRewardCode={handleApplyRewardCode}
            onLogout={handleCustomerLogout}
            onSelectProduct={handleSelectProduct}
            onNavigate={navigate}
          />
        )}

        {screen === 'admin' && (
          <AdminScreen
            adminToken={adminToken}
            gateways={gateways}
            onAdminTokenChange={setAdminToken}
            onProductsChanged={fetchProducts}
          />
        )}
      </main>

      {/* Bag Toast Notification */}
      {bagToast && (
        <div className="fixed bottom-32 md:bottom-20 right-4 left-4 md:left-auto z-50 md:w-80 bg-[#0A0A0B] text-white rounded-xl px-4 py-3 shadow-lg border border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-xs font-medium truncate">{bagToast}</span>
          <button
            type="button"
            onClick={() => {
              setBagToast(null);
              navigate('cart');
            }}
            className="text-xs font-semibold text-[#008C45] hover:underline whitespace-nowrap shrink-0"
          >
            View Bag
          </button>
        </div>
      )}

      {/* Floating WhatsApp Support Button across all screens */}
      <WhatsAppFloatingButton
        screen={screen}
        selectedProduct={selectedProduct}
        trackingOrderNumber={trackingOrderNumber}
      />

      {/* Footer */}
      <footer
        className="bg-[#0A0A0B] text-zinc-300 border-t border-zinc-800 pb-20 md:pb-0 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(10,10,11,0.88) 0%, rgba(10,10,11,0.95) 100%), url('${BRAND_THEME_BACKGROUND}')`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 text-xs">
          <NewsletterSignup />
          <FooterFaq />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src={OFFICIAL_LOGO_IMAGE}
                alt="NDWANGU 2.5 Logo"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover bg-black border border-zinc-700 shrink-0"
              />
              <div className="font-display text-xl font-extrabold text-white">NDWANGU 2.5</div>
            </div>
            <TricoloreBar className="h-1 w-14" />
            <p className="text-zinc-400 leading-relaxed">
              {BUSINESS_INFO.subBrand} · {BUSINESS_INFO.address}. WhatsApp: {BUSINESS_INFO.whatsapp} · FB: {BUSINESS_INFO.facebook} · TikTok: {BUSINESS_INFO.tiktok}.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-white">Shop</div>
            <div className="flex flex-col items-start gap-1.5">
              <button type="button" onClick={() => { setSelectedCategory('All'); navigate('shop'); }} className="hover:text-white">All Apparel</button>
              <button type="button" onClick={() => { setSelectedCategory('Hoodies'); navigate('shop'); }} className="hover:text-white">Hoodies &amp; Tracksuits</button>
              <button type="button" onClick={() => { setSelectedCategory('T-Shirts'); navigate('shop'); }} className="hover:text-white">T-Shirts &amp; Headwear</button>
              <button type="button" onClick={() => { setSelectedCategory('Shoes'); navigate('shop'); }} className="hover:text-white">Footwear &amp; Accessories</button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-white">Customer Care</div>
            <div className="flex flex-col items-start gap-1.5">
              <button type="button" onClick={() => navigate('login')} className="hover:text-white">Customer Login</button>
              <button type="button" onClick={() => navigate('register')} className="hover:text-white">Customer Registration</button>
              <button type="button" onClick={() => navigate('orders')} className="hover:text-white">My Orders</button>
              <button type="button" onClick={() => navigate('tracking')} className="hover:text-white">Order Tracking</button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-white">Management &amp; Payments</div>
            <div className="flex flex-col items-start gap-1.5">
              <button type="button" onClick={() => navigate('profile')} className="hover:text-white">Customer Profile</button>
              <button type="button" onClick={() => navigate('admin')} className="hover:text-white">Admin Dashboard</button>
              <span className="text-zinc-400 pt-1">PayFast · Ozow · Yoco · COD (ZAR)</span>
            </div>
          </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (< md) — 56px height, total sticky height 108px (<15% viewport) */}
      <nav
        aria-label="Mobile thumb navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              screen === 'home' ? 'text-[#008C45]' : 'text-zinc-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-medium">Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('shop')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              screen === 'shop' || screen === 'product' ? 'text-[#008C45]' : 'text-zinc-500'
            }`}
          >
            <Store className="w-5 h-5" />
            <span className="text-[10px] font-medium">Shop</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('tracking')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              screen === 'tracking' ? 'text-[#008C45]' : 'text-zinc-500'
            }`}
          >
            <Search className="w-5 h-5" />
            <span className="text-[10px] font-medium">Track</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('orders')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              screen === 'orders' ? 'text-[#008C45]' : 'text-zinc-500'
            }`}
          >
            <Package className="w-5 h-5" />
            <span className="text-[10px] font-medium">Orders</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(customerUser ? 'profile' : 'login')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              screen === 'profile' || screen === 'login' || screen === 'register' || screen === 'admin'
                ? 'text-[#008C45]'
                : 'text-zinc-500'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px] font-medium">Account</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
