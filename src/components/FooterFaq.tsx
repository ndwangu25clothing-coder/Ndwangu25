import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { BUSINESS_INFO } from '../utils/format';

interface FaqItem {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'delivery-times',
    topic: 'Delivery times',
    question: 'What are the nationwide delivery times across South Africa?',
    answer:
      'Gauteng and Duduza orders arrive in 1–2 business days, Cape Town & KwaZulu-Natal in 2–3 business days, and all other provinces in 3–4 business days via The Courier Guy or Pargo Click & Collect. Orders over R 1,000 qualify for free standard courier delivery.',
  },
  {
    id: 'return-policy',
    topic: 'Return policy',
    question: 'What is your return and size exchange policy?',
    answer: `We offer a 14-day South African return and size exchange guarantee on unworn, unwashed items with original tags attached. Message our studio on WhatsApp (${BUSINESS_INFO.whatsapp}) with your NDW-2026 order number to arrange a courier pickup or exchange.`,
  },
  {
    id: 'payment-methods',
    topic: 'Payment methods',
    question: 'Which payment methods are supported in ZAR?',
    answer:
      'We support PayFast (Visa, Mastercard, Instant EFT, Mobicred), Ozow Instant EFT, Yoco Card Checkout, and Cash on Delivery (COD) in South African Rand. Prices and stock are verified server-side before generating your courier waybill.',
  },
  {
    id: 'kotini-points-sizing',
    topic: 'Sizing & Kotini Points',
    question: 'How do I check garment measurements and earn Kotini Points?',
    answer:
      'Open any product and tap "Size Guide & Measurements" to view detailed cm/inch chest, length, and waist charts for T-Shirts, Hoodies, and Trousers. Registered customers receive 25 welcome points and earn 1 Kotini Point per R 10 spent toward R 50, R 150, and R 350 vouchers.',
  },
];

export const FooterFaq: React.FC = () => {
  const [sectionOpen, setSectionOpen] = useState(true);
  const [openIds, setOpenIds] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section
      aria-labelledby="footer-faq-heading"
      className="border-b border-zinc-800 pb-8 mb-8 space-y-4"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-white">
          <HelpCircle className="w-4 h-4 text-[#008C45] shrink-0" />
          <h3 id="footer-faq-heading" className="font-display text-xl font-bold tracking-tight">
            Frequently Asked Questions
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setSectionOpen((v) => !v)}
          aria-expanded={sectionOpen}
          aria-controls="footer-faq-list"
          className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-xs font-semibold text-zinc-200 hover:border-zinc-600 transition-colors"
        >
          <span>{sectionOpen ? 'Hide FAQs' : 'Show FAQs'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${sectionOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {sectionOpen && (
        <div id="footer-faq-list" className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openIds.includes(item.id);
            const panelId = `faq-panel-${item.id}`;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-zinc-900 transition-colors"
                >
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#008C45]">
                      {item.topic}
                    </span>
                    <span className="block text-xs sm:text-sm font-semibold text-white mt-0.5">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#008C45]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    className="px-4 pb-4 pt-1 text-xs text-zinc-300 leading-relaxed border-t border-zinc-800/80"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
