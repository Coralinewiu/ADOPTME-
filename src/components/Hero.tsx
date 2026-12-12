import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Flame,
  Flower2,
  HeartHandshake,
  LocateFixed,
  MapPin,
  ShoppingBag,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type { LocatorCategory } from '../types';
import { PHILIPPINE_CITIES } from '../utils/format';
import { MascotAvatar } from './Mascot';

interface HeroProps {
  selectedCity: string;
  onCitySearch: (city: string) => void;
  onUseMyLocation: () => void;
  onSelectCategory: (category: LocatorCategory) => void;
  onEmergencyVetSearch: () => void;
  onBrowseMarketplace: () => void;
}

const SERVICE_CATEGORIES: Array<{
  category: LocatorCategory;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    category: 'Veterinary Clinic',
    description: '24/7 emergency vets, vaccines & check-ups',
    icon: Stethoscope,
  },
  {
    category: 'Pet Hotel',
    description: 'Air-conditioned suites & monitored boarding',
    icon: Building2,
  },
  {
    category: 'Adoption Center',
    description: 'Verified rescues with 0% platform commission',
    icon: HeartHandshake,
  },
  {
    category: 'Pet Cremation',
    description: 'Dignified aquamation, urns & gentle pickup',
    icon: Flame,
  },
  {
    category: 'Pet Cemetery',
    description: 'Peaceful memorial gardens, plots & pet burial',
    icon: Flower2,
  },
  {
    category: 'Pet Store',
    description: 'Daily nutrition, litter & health essentials',
    icon: ShoppingBag,
  },
  {
    category: 'Pet Accessories Shop',
    description: 'Collars, beds, toys & warm-weather wear',
    icon: Sparkles,
  },
];

export const Hero: React.FC<HeroProps> = ({
  selectedCity,
  onCitySearch,
  onUseMyLocation,
  onSelectCategory,
  onEmergencyVetSearch,
  onBrowseMarketplace,
}) => {
  const [cityInput, setCityInput] = useState(
    selectedCity === 'All' ? '' : selectedCity
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCitySearch(cityInput.trim() || 'All');
  };

  return (
    <section className="relative overflow-hidden bg-paw-dots pt-8 pb-14 sm:pt-12 sm:pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Hero Split */}
        <div className="grid grid-cols-1 items-stretch gap-8 rounded-[2rem] border border-purple-300/80 bg-gradient-to-br from-[#F7E8FF]/92 via-[#FFE6F4]/92 to-[#F0DCFF]/92 p-6 shadow-xl shadow-purple-700/10 backdrop-blur-sm sm:p-10 lg:grid-cols-12 dark:border-purple-800/60 dark:from-[#26113D]/95 dark:via-[#361344]/95 dark:to-[#1E0F35]/95">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-sm font-medium text-purple-700 dark:text-purple-300">
              Luzon · Visayas · Mindanao · All Around the Philippines
            </p>
            <h1
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Everything your pet needs,{' '}
              <span className="bg-gradient-to-r from-[#ec4899] to-[#7c3aed] bg-clip-text text-transparent">
                one tap away
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Shop trusted Philippine pet stores, book vet check-ups and grooming with
              upfront PHP prices, locate 24-hour emergency clinics, or welcome an Aspin or
              Puspin home.
            </p>

            {/* City Search + Geolocation */}
            <form
              onSubmit={handleSubmit}
              className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-pink-500" />
                <input
                  type="text"
                  list="ph-cities"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Search any city or province in the Philippines"
                  aria-label="Search by Philippine city or province"
                  className="h-12 w-full rounded-full border border-purple-200 bg-purple-50/50 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
                <datalist id="ph-cities">
                  {PHILIPPINE_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
              <button
                type="submit"
                className="h-12 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-6 text-sm font-semibold text-white shadow-md shadow-pink-500/20 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                Locate near me
              </button>
              <button
                type="button"
                onClick={onUseMyLocation}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-5 text-sm font-semibold text-slate-800 hover:border-pink-400 transition-colors dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-100 whitespace-nowrap shrink-0"
              >
                <LocateFixed className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <span>Use my location</span>
              </button>
            </form>

            {/* Secondary Action Strip: Marketplace + 24H Emergency */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBrowseMarketplace}
                className="inline-flex items-center gap-2 rounded-full bg-purple-100/80 px-5 py-2.5 text-sm font-semibold text-purple-800 hover:bg-purple-200/80 transition-colors dark:bg-purple-900/40 dark:text-purple-200 whitespace-nowrap"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Browse Marketplace</span>
              </button>
              <button
                type="button"
                onClick={onEmergencyVetSearch}
                className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 whitespace-nowrap"
              >
                <AlertTriangle className="h-4 w-4" />
                <span>Lost pet or emergency? Find 24-hour vets</span>
              </button>
            </div>
          </div>

          {/* Right Column: Superhero Cat Mascot */}
          <div className="flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-[#F3C6FF] via-[#FBC2E4] to-[#E3C1FF] p-6 lg:col-span-5 dark:from-[#3C1459] dark:via-[#4F1649] dark:to-[#29104A]">
            <MascotAvatar size="xl" animate showBubble />
          </div>
        </div>

        {/* 7 Service Category Cards */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATEGORIES.map(({ category, description, icon: Icon }, idx) => (
            <div
              key={category}
              className={`flex items-center justify-between gap-4 rounded-3xl border border-purple-300/75 bg-gradient-to-br from-[#FAF0FF]/95 via-[#FFF0F8]/95 to-[#F3E2FF]/95 p-5 shadow-sm backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-purple-800/60 dark:from-[#25123B] dark:to-[#301440] ${
                idx === SERVICE_CATEGORIES.length - 1 ? 'sm:col-span-2 lg:col-span-3' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-100/80 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900 truncate dark:text-white">
                    {category}
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory(category)}
                className="shrink-0 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                Locate near me
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
