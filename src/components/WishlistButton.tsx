import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';

interface WishlistButtonProps {
  isWishlisted: boolean;
  productName?: string;
  variant?: 'card' | 'detail';
  onToggle: () => void;
}

export const WishlistButton: React.FC<WishlistButtonProps> = ({
  isWishlisted,
  productName,
  variant = 'card',
  onToggle,
}) => {
  const [pulseId, setPulseId] = useState(0);
  const [showRing, setShowRing] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const adding = !isWishlisted;
    setPulseId((n) => n + 1);
    if (adding) {
      setShowRing(true);
      window.setTimeout(() => setShowRing(false), 450);
    } else {
      setShowRing(false);
    }
    onToggle();
  };

  const label = productName
    ? isWishlisted
      ? `Remove ${productName} from saved items`
      : `Save ${productName}`
    : isWishlisted
    ? 'Remove from saved items'
    : 'Save item';

  const baseClass =
    variant === 'card'
      ? 'absolute top-2.5 right-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm text-[#0A0A0B] border border-zinc-200/80 transition-colors hover:bg-[#0A0A0B] hover:text-white'
      : 'relative min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-zinc-200 text-[#0A0A0B] hover:border-[#0A0A0B] transition-colors bg-white';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isWishlisted}
      aria-label={label}
      className={baseClass}
    >
      {showRing && (
        <motion.span
          key={`ring-${pulseId}`}
          initial={{ scale: 0.7, opacity: 0.65 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.42, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-full border-2 border-[#CD212A]"
        />
      )}

      <motion.span
        key={pulseId}
        initial={false}
        animate={
          pulseId > 0
            ? { scale: [1, 1.34, 0.92, 1.18, 1] }
            : { scale: 1 }
        }
        transition={{
          duration: 0.45,
          times: [0, 0.24, 0.48, 0.74, 1],
          ease: 'easeOut',
        }}
        className="inline-flex items-center justify-center"
      >
        <Heart
          className={`w-4 h-4 transition-colors duration-200 ${
            isWishlisted ? 'fill-[#CD212A] text-[#CD212A]' : ''
          }`}
        />
      </motion.span>
    </button>
  );
};
