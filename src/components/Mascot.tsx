import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { PawPrint } from 'lucide-react';
import { playMeow } from '../utils/petSounds';

export const MASCOT_IMAGE_URL =
  '/src/assets/images/mascot_superhero_cat_1795757486559.jpg';

const HERO_MESSAGES = [
  "Need cat food? I'll fetch it!",
  '24/7 vets nearby? On my way!',
  'Adopt a furry friend—0% platform fee!',
  'Nationwide delivery across the Philippines!',
];

interface TreatDrop {
  id: number;
  leftPct: number;
  delay: number;
  duration: number;
  size: number;
  rotateFrom: number;
  rotateTo: number;
  swayX: number;
  variant: 'bone' | 'fish' | 'paw' | 'heart';
  color: string;
}

const TREAT_COLORS = ['#ec4899', '#f472b6', '#db2777', '#fb7185', '#f9a8d4'];

const PinkTreatSvg: React.FC<{
  variant: TreatDrop['variant'];
  color: string;
  size: number;
}> = ({ variant, color, size }) => {
  if (variant === 'fish') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path
          d="M22 16c-3-5-9-7-14-5 2 2 2 8 0 10 5 2 11 0 14-5zm0 0l6-5v10l-6-5z"
          fill={color}
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="13" cy="14.5" r="1.4" fill="#fff" />
      </svg>
    );
  }
  if (variant === 'paw') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <g fill={color} stroke="#fff" strokeWidth="1.5">
          <ellipse cx="9" cy="11" rx="2.6" ry="3.4" transform="rotate(-15 9 11)" />
          <ellipse cx="16" cy="8.5" rx="2.6" ry="3.4" />
          <ellipse cx="23" cy="11" rx="2.6" ry="3.4" transform="rotate(15 23 11)" />
          <path d="M16 14c-4 0-6.8 2.8-6.8 5.8 0 2.3 1.7 3.9 3.9 3.9 1.1 0 2-.4 2.9-.4s1.8.4 2.9.4c2.2 0 3.9-1.6 3.9-3.9 0-3-2.8-5.8-6.8-5.8z" />
        </g>
      </svg>
    );
  }
  if (variant === 'heart') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path
          d="M16 26s-9-5.6-9-12.2C7 10.3 9.7 8 12.8 8c1.8 0 3.2 1 3.2 2.3C16 9 17.4 8 19.2 8 22.3 8 25 10.3 25 13.8 25 20.4 16 26 16 26z"
          fill={color}
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path
        d="M8.5 12a2.8 2.8 0 1 1 2.4-4.2A2.8 2.8 0 0 1 14 10.8h4a2.8 2.8 0 1 1 3.1-3A2.8 2.8 0 1 1 23.5 12v8a2.8 2.8 0 1 1-2.4 4.2A2.8 2.8 0 0 1 18 21.2h-4a2.8 2.8 0 1 1-3.1 3A2.8 2.8 0 1 1 8.5 20v-8z"
        transform="rotate(35 16 16)"
        fill={color}
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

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
  const [isFlying, setIsFlying] = useState(false);
  const [flightKey, setFlightKey] = useState(0);
  const [treatRain, setTreatRain] = useState<TreatDrop[]>([]);
  const [flightBubble, setFlightBubble] = useState<string | null>(null);
  const lastTouchRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (!showBubble || bubbleText) return;
    const timer = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % HERO_MESSAGES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, [showBubble, bubbleText]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerFlightAndTreats = () => {
    if (!animate || isFlying) return;

    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];

    playMeow();
    setIsFlying(true);
    setFlightKey((k) => k + 1);
    setFlightBubble('WHOOSH! Be right back with pink treats!');

    // Start raining pink treats right as the superhero cat swoops back
    const rainTimer = window.setTimeout(() => {
      setFlightBubble('Special delivery! Raining pink treats!');
      const variants: TreatDrop['variant'][] = ['bone', 'fish', 'paw', 'heart'];
      const drops: TreatDrop[] = Array.from({ length: 36 }, (_, idx) => ({
        id: Date.now() + idx,
        leftPct: Math.random() * 96 + 2,
        delay: Math.random() * 0.85,
        duration: 2.1 + Math.random() * 1.4,
        size: 24 + Math.floor(Math.random() * 16),
        rotateFrom: Math.random() * 60 - 30,
        rotateTo: Math.random() * 420 - 210,
        swayX: Math.random() * 70 - 35,
        variant: variants[idx % variants.length],
        color: TREAT_COLORS[idx % TREAT_COLORS.length],
      }));
      setTreatRain(drops);
    }, 850);

    const landTimer = window.setTimeout(() => {
      setIsFlying(false);
    }, 1750);

    const clearRainTimer = window.setTimeout(() => {
      setTreatRain([]);
      setFlightBubble(null);
    }, 4500);

    timersRef.current.push(rainTimer, landTimer, clearRainTimer);
  };

  const handleTouchEnd = () => {
    if (!animate) return;
    const now = Date.now();
    if (now - lastTouchRef.current < 320) {
      lastTouchRef.current = 0;
      triggerFlightAndTreats();
    } else {
      lastTouchRef.current = now;
    }
  };

  const sizeClasses = {
    sm: 'w-9 h-9 rounded-xl',
    md: 'w-16 h-16 rounded-2xl',
    lg: 'w-32 h-32 rounded-3xl',
    xl: 'w-60 h-60 sm:w-72 sm:h-72 rounded-[2rem]',
  }[size];

  const activeMessage = flightBubble || bubbleText || HERO_MESSAGES[msgIndex];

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
        key={flightKey}
        onDoubleClick={animate ? triggerFlightAndTreats : undefined}
        onTouchEnd={animate ? handleTouchEnd : undefined}
        animate={
          isFlying
            ? {
                y: [0, 14, -440, -440, -18, 0],
                x: [0, -10, 95, -85, 6, 0],
                scale: [1, 0.94, 0.5, 0.55, 1.12, 1],
                rotate: [0, -8, 18, -14, 4, 0],
                opacity: [1, 1, 0, 0, 1, 1],
              }
            : undefined
        }
        transition={
          isFlying
            ? {
                duration: 1.7,
                times: [0, 0.12, 0.42, 0.56, 0.86, 1],
                ease: 'easeInOut',
              }
            : { type: 'spring', stiffness: 320, damping: 18 }
        }
        whileHover={
          animate && !isFlying
            ? { y: -8, scale: 1.04, rotate: -1.5 }
            : undefined
        }
        title={animate ? 'Double-tap to fly & rain pink treats!' : undefined}
        className={`relative select-none overflow-hidden bg-gradient-to-br from-pink-100 via-purple-50 to-violet-100 dark:from-pink-950/50 dark:via-purple-950/60 dark:to-violet-950/60 ${sizeClasses} ${
          animate && !isFlying
            ? 'animate-mascot-float cursor-pointer shadow-xl shadow-purple-500/15'
            : animate
              ? 'cursor-pointer shadow-xl shadow-pink-500/30'
              : ''
        }`}
      >
        {!imgError ? (
          <img
            src={MASCOT_IMAGE_URL}
            alt="Adopt Me superhero tabby cat mascot in red mask and cape"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-pink-500">
            <PawPrint className="h-1/2 w-1/2" />
          </div>
        )}
      </motion.div>

      {treatRain.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
          >
            {treatRain.map((drop) => (
              <motion.div
                key={drop.id}
                initial={{
                  y: -60,
                  x: 0,
                  opacity: 0,
                  rotate: drop.rotateFrom,
                  scale: 0.8,
                }}
                animate={{
                  y: '110vh',
                  x: [0, drop.swayX, -drop.swayX * 0.5, drop.swayX * 0.3],
                  opacity: [0, 1, 1, 0.9, 0],
                  rotate: drop.rotateTo,
                  scale: [0.85, 1.05, 1],
                }}
                transition={{
                  duration: drop.duration,
                  delay: drop.delay,
                  ease: 'easeIn',
                }}
                style={{
                  position: 'absolute',
                  left: `${drop.leftPct}%`,
                  top: 0,
                  filter: 'drop-shadow(0 4px 8px rgba(236, 72, 153, 0.35))',
                }}
              >
                <PinkTreatSvg
                  variant={drop.variant}
                  color={drop.color}
                  size={drop.size}
                />
              </motion.div>
            ))}
          </div>,
          document.body
        )}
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
