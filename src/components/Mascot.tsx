import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { PawPrint } from 'lucide-react';

export const MASCOT_IMAGE_URL =
  '/src/assets/images/mascot_superhero_cat_1795757486559.jpg';

const HERO_MESSAGES = [
  "Need cat food? I'll fetch it!",
  '24/7 vets nearby? On my way!',
  'Adopt a furry friend—0% platform fee!',
  'Same-day delivery in Metro Manila!',
];

interface MascotAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
  showBubble?: boolean;
  bubbleText?: string;
  className?: string;
}

export const MascotAvatar: React.FC<MascotAvatarProps> = ({
  size = 'md',
  animate = false,
  showBubble = false,
  bubbleText,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (!showBubble || bubbleText) return;
    const timer = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % HERO_MESSAGES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [showBubble, bubbleText]);

  const sizeClasses = {
    sm: 'w-9 h-9 rounded-xl',
    md: 'w-16 h-16 rounded-2xl',
    lg: 'w-32 h-32 rounded-3xl',
    xl: 'w-60 h-60 sm:w-72 sm:h-72 rounded-[2rem]',
  }[size];

  const activeMessage = bubbleText || HERO_MESSAGES[msgIndex];

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      {showBubble && (
        <motion.div
          key={activeMessage}
          initial={{ opacity: 0, y: 6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="mb-3 max-w-[260px] rounded-2xl border border-purple-200/80 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-800 shadow-md dark:border-purple-800/60 dark:bg-[#231B36] dark:text-slate-100"
        >
          <span>{activeMessage} huss huss</span>
          <span
            aria-hidden="true"
            className="absolute left-1/2 -bottom-1.5 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b border-purple-200/80 bg-white dark:border-purple-800/60 dark:bg-[#231B36]"
          />
        </motion.div>
      )}

      <motion.div
        whileHover={
          animate
            ? { y: -8, scale: 1.04, rotate: -1.5 }
            : undefined
        }
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
        className={`relative overflow-hidden bg-gradient-to-br from-pink-100 via-purple-50 to-violet-100 dark:from-pink-950/50 dark:via-purple-950/60 dark:to-violet-950/60 ${sizeClasses} ${
          animate ? 'animate-mascot-float cursor-pointer shadow-xl shadow-purple-500/15' : ''
        }`}
      >
        {!imgError ? (
          <img
            src={MASCOT_IMAGE_URL}
            alt="Adopt Me superhero tabby cat mascot in red mask and cape"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-pink-500">
            <PawPrint className="h-1/2 w-1/2" />
          </div>
        )}
      </motion.div>
    </div>
  );
};

interface MascotEmptyStateProps {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const MascotEmptyState: React.FC<MascotEmptyStateProps> = ({
  title,
  message,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-purple-200/70 bg-white/80 px-6 py-10 text-center dark:border-purple-900/50 dark:bg-[#1B152A]/80">
      <MascotAvatar size="lg" animate bubbleText={message} showBubble />
      <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-slate-600 dark:text-slate-300">
        {message}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-pink-500/20 transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
