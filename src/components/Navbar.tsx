import React, { useState } from 'react';
import {
  Heart,
  Menu,
  PackageCheck,
  Search,
  ShoppingBag,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { User } from '../types';
import { MascotAvatar } from './Mascot';
import {
  isPetSoundEnabled,
  playArfArf,
  setPetSoundEnabled,
} from '../utils/petSounds';

export type AppView =
  | 'home'
  | 'orders'
  | 'saved'
  | 'seller'
  | 'admin'
  | 'contact'
  | 'privacy';

interface NavbarProps {
  user: User | null;
  cartCount: number;
  savedCount: number;
  activeView: AppView;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onNavigateSection: (sectionId: string) => void;
  onSwitchView: (view: AppView) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  cartCount,
  savedCount,
  activeView,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigateSection,
  onSwitchView,
  onOpenCart,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    isPetSoundEnabled()
  );

  const toggleSound = () => {
    const next = !soundEnabled;
    setPetSoundEnabled(next);
    setSoundEnabled(next);
    if (next) {
      playArfArf();
    }
  };

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (activeView !== 'home') {
      onSwitchView('home');
      setTimeout(() => onNavigateSection(sectionId), 60);
    } else {
      onNavigateSection(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-purple-300/80 bg-gradient-to-r from-[#F0D9FF]/92 via-[#FCE0F1]/92 to-[#EAD1FF]/92 backdrop-blur-md dark:border-purple-900/60 dark:from-[#1E0C33]/92 dark:via-[#2D1039]/92 dark:to-[#1A0B2D]/92">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand Wordmark with Mascot */}
        <button
          type="button"
          onClick={() => {
            onSwitchView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-xl"
        >
          <MascotAvatar size="sm" />
          <span className="font-display text-xl font-extrabold tracking-tight bg-gradient-to-r from-[#ec4899] to-[#7c3aed] bg-clip-text text-transparent">
            Adopt Me
          </span>
        </button>

        {/* Zone 2: Primary Navigation + Compact Search */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('marketplace')}
            className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors whitespace-nowrap shrink-0"
          >
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('locator')}
            className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors whitespace-nowrap shrink-0"
          >
            Locate near me
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('adopt')}
            className="hover:text-pink-600 dark:hover:text-pink-400 transition-colors whitespace-nowrap shrink-0"
          >
            Adopt
          </button>
          <button
            type="button"
            onClick={() => {
              onSwitchView('contact');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'contact'
                ? 'font-semibold text-pink-600 dark:text-pink-400'
                : 'hover:text-pink-600 dark:hover:text-pink-400'
            }`}
          >
            Contact / FAQ&apos;s
          </button>

          {user?.role === 'seller' && (
            <button
              type="button"
              onClick={() => onSwitchView('seller')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'seller'
                  ? 'font-semibold text-pink-600 dark:text-pink-400'
                  : 'hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Seller Hub
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSwitchView('admin')}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'admin'
                  ? 'font-semibold text-pink-600 dark:text-pink-400'
                  : 'hover:text-pink-600 dark:hover:text-pink-400'
              }`}
            >
              Admin
            </button>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
            className="hidden lg:flex items-center rounded-full border border-purple-200 bg-purple-50/70 px-3 py-1.5 focus-within:border-pink-500 dark:border-purple-800/70 dark:bg-[#1E1730]"
          >
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search food, vets, pets..."
              aria-label="Search products and pet services"
              className="ml-2 w-40 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            />
          </form>
        </nav>

        {/* Zone 3: Cart & Account Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            data-pet-sound="none"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute cute pet button sounds' : 'Unmute cute pet button sounds'}
            title={soundEnabled ? 'Pet button sounds: ON' : 'Pet button sounds: OFF'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-purple-200/80 text-slate-700 hover:border-pink-400 hover:text-pink-600 transition-colors dark:border-purple-800 dark:text-slate-200"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-pink-500" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSwitchView('saved')}
            aria-label={`Saved places and favorites (${savedCount})`}
            className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-purple-200/80 text-slate-700 hover:border-pink-400 hover:text-pink-600 transition-colors dark:border-purple-800 dark:text-slate-200 relative"
          >
            <Heart className="h-4 w-4" />
            {savedCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-purple-600 px-1 text-[10px] font-bold text-white font-mono-tabular">
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSwitchView('orders')}
            aria-label="My orders"
            className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-purple-200/80 text-slate-700 hover:border-pink-400 hover:text-pink-600 transition-colors dark:border-purple-800 dark:text-slate-200"
          >
            <PackageCheck className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="relative inline-flex h-10 items-center gap-1.5 rounded-full border border-purple-200/80 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:border-pink-400 transition-colors dark:border-purple-800 dark:bg-[#1E1730] dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4 text-pink-500" />
            <span className="font-mono-tabular">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 text-sm font-semibold text-white shadow-sm shadow-pink-500/20 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <UserIcon className="h-4 w-4" />
            <span className="max-w-[110px] truncate">
              {user ? user.name.split(' ')[0] : 'Login'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-purple-200/80 text-slate-700 md:hidden dark:border-purple-800 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-purple-100 bg-white px-4 py-4 md:hidden dark:border-purple-900/50 dark:bg-[#140F21]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onSearchSubmit();
            }}
            className="mb-3 flex items-center rounded-full border border-purple-200 bg-purple-50/70 px-3.5 py-2 dark:border-purple-800 dark:bg-[#1E1730]"
          >
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products, vets, pets..."
              className="ml-2 w-full bg-transparent text-sm text-slate-800 focus:outline-none dark:text-slate-100"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <button
              type="button"
              onClick={() => handleLinkClick('marketplace')}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('locator')}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              Locate near me
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('adopt')}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              Adopt pets
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              Contact / FAQ&apos;s
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView('privacy');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView('orders');
              }}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              My orders
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchView('saved');
              }}
              className="rounded-xl bg-purple-50/70 px-3 py-2.5 text-left text-slate-800 dark:bg-[#1E1730] dark:text-slate-100"
            >
              Saved ({savedCount})
            </button>
            {user?.role === 'seller' && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchView('seller');
                }}
                className="rounded-xl bg-pink-50 px-3 py-2.5 text-left font-semibold text-pink-700 dark:bg-pink-950/40 dark:text-pink-300"
              >
                Seller Hub
              </button>
            )}
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSwitchView('admin');
                }}
                className="rounded-xl bg-purple-100 px-3 py-2.5 text-left font-semibold text-purple-800 dark:bg-purple-950/60 dark:text-purple-200"
              >
                Admin Console
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
