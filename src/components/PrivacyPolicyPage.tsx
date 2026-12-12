import React from 'react';
import {
  ArrowLeft,
  Database,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBackHome: () => void;
  onOpenContact: () => void;
}

const POLICY_SECTIONS = [
  {
    icon: UserCheck,
    title: '1. Information You Provide',
    body: 'When you create an account, place a marketplace order, book a vet or grooming slot, or submit a 0%-commission adoption inquiry, we collect the details you enter—such as your name, email address, phone number, Philippine city, delivery address, and optional pet care notes.',
  },
  {
    icon: MapPin,
    title: '2. Location & GPS Pin Data',
    body: 'Browser GPS access is strictly optional and only requested when you click "Use GPS" or "Use My GPS". Your coordinates are used solely to center the Pet Care Locator map and sort nearby clinics, shelters, pet hotels, stores, and pet cemeteries by distance. You can decline GPS permission anytime and use "Pin Where I Am" or drag the map pin manually.',
  },
  {
    icon: Database,
    title: '3. Local Browser Storage & App State',
    body: 'To keep Adopt Me fast and responsive, your shopping cart, saved clinics, favorite adoptable pets, and active login session are stored locally in your browser. Order tracking, seller listings, reviews, and map pins are handled by the app server.',
  },
  {
    icon: ShieldCheck,
    title: '4. How We Use Your Information',
    body: 'We use your details to process orders and service bookings, forward adoption applications directly to verified shelters, calculate seller payouts and platform commissions, and display verified customer reviews.',
  },
  {
    icon: Lock,
    title: '5. Your Controls & Data Choices',
    body: 'You may sign out of your account at any time, remove items from your cart or saved list, or update your business map pin from the Seller Hub. For privacy questions or data removal requests, reach out through our Contact / FAQ\'s page.',
  },
];

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  onBackHome,
  onOpenContact,
}) => {
  return (
    <section id="privacy-policy" className="py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:text-pink-600 dark:text-purple-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Storefront</span>
        </button>

        <div className="rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 p-6 shadow-sm sm:p-10 dark:border-purple-800/60 dark:bg-[#221138]">
          <div className="flex flex-col gap-4 border-b border-purple-200/80 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-purple-800/60">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 dark:text-purple-300">
                <ShieldCheck className="h-4 w-4 text-pink-500" />
                <span>Adopt Me Philippines · Last updated December 2026</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                privacy policy
              </h1>
              <p className="mt-1 text-sm text-slate-700 dark:text-purple-100/80">
                How Adopt Me handles your account details, orders, adoption inquiries, and optional GPS pins.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenContact}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity sm:self-auto"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Contact / FAQ&apos;s</span>
            </button>
          </div>

          <div className="mt-7 space-y-4">
            {POLICY_SECTIONS.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border border-purple-200/70 bg-white/90 p-5 dark:border-purple-900/50 dark:bg-[#1B152A]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {title}
                  </h2>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
