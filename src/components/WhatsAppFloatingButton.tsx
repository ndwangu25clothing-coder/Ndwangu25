import React from 'react';
import type { Product, ScreenId } from '../types';
import { BUSINESS_INFO } from '../utils/format';

interface WhatsAppFloatingButtonProps {
  screen: ScreenId;
  selectedProduct: Product | null;
  trackingOrderNumber: string | null;
}

export const WhatsAppFloatingButton: React.FC<WhatsAppFloatingButtonProps> = ({
  screen,
  selectedProduct,
  trackingOrderNumber,
}) => {
  let prefilledMessage =
    'Hello NDWANGU 2.5 Kotini Lifestyle, I have a customer support query.';

  if (screen === 'product' && selectedProduct) {
    prefilledMessage = `Hello NDWANGU 2.5 Kotini Lifestyle, I need support regarding ${selectedProduct.name} (SKU ${selectedProduct.sku}).`;
  } else if (screen === 'tracking' && trackingOrderNumber) {
    prefilledMessage = `Hello NDWANGU 2.5 Kotini Lifestyle, I need support with my order ${trackingOrderNumber}.`;
  } else if (screen === 'cart' || screen === 'checkout') {
    prefilledMessage =
      'Hello NDWANGU 2.5 Kotini Lifestyle, I need assistance with my order checkout and delivery.';
  }

  const href = `https://wa.me/${BUSINESS_INFO.whatsappInternational}?text=${encodeURIComponent(
    prefilledMessage
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with NDWANGU 2.5 support on WhatsApp (${BUSINESS_INFO.whatsapp})`}
      title={`WhatsApp Support · ${BUSINESS_INFO.whatsapp}`}
      className="fixed bottom-[72px] right-4 md:bottom-6 md:right-6 z-40 min-h-[48px] px-4 py-2.5 inline-flex items-center gap-2 rounded-2xl bg-[#008C45] hover:bg-[#007338] text-white text-xs font-bold tracking-wide shadow-lg shadow-black/25 border border-white/20 transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0B]"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-5 h-5 shrink-0"
        aria-hidden="true"
      >
        <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 5L2 22l5.15-1.35a9.94 9.94 0 0 0 4.88 1.27h.01c5.52 0 9.99-4.47 9.99-9.99C22.03 6.47 17.55 2 12.03 2Zm5.8 14.18c-.25.7-1.45 1.33-2 1.41-.51.08-1.17.11-1.88-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.38.79-.38.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.36 1.46.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.08.12.08.7-.17 1.4Z" />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
};
