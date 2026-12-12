import React, { useState } from 'react';
import { Shield, Store, User as UserIcon, X } from 'lucide-react';
import type { LocatorCategory, PhilippineCity, User, UserRole } from '../types';
import { PHILIPPINE_CITIES } from '../utils/format';

interface AuthModalProps {
  open: boolean;
  currentUser: User | null;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  currentUser,
  onClose,
  onAuthenticated,
  onLogout,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [role, setRole] = useState<UserRole>('customer');
  const [name, setName] = useState('Sofia Reyes');
  const [email, setEmail] = useState('sofia@adoptme.ph');
  const [city, setCity] = useState<PhilippineCity>('Manila');
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] =
    useState<LocatorCategory>('Pet Store');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const quickDemoLogin = async (demoRole: UserRole) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: demoRole }),
      });
      const userData = await res.json();
      onAuthenticated(userData);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint =
        mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          role,
          city,
          businessName,
          businessCategory,
        }),
      });
      const userData = await res.json();
      onAuthenticated(userData);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-purple-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-purple-900 dark:bg-[#1B152A]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
        >
          <X className="h-4 w-4" />
        </button>

        {currentUser && (
          <div className="mb-5 rounded-2xl border border-purple-200/80 bg-purple-50/70 p-4 dark:border-purple-800 dark:bg-[#241C38]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-purple-600 dark:text-purple-300 capitalize">
                  Signed in as {currentUser.role}
                </p>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {currentUser.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="rounded-full border border-purple-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-pink-400 dark:border-purple-700 dark:text-slate-200"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        <h2
          id="auth-modal-title"
          className="font-display text-xl font-bold text-slate-900 dark:text-white"
        >
          {mode === 'login' ? 'Sign in to Adopt Me' : 'Create Adopt Me Account'}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Switch roles anytime to test Customer, Seller, or Platform Admin tools.
        </p>

        {/* One-Click Demo Role Switcher */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => quickDemoLogin('customer')}
            className="flex flex-col items-center gap-1 rounded-2xl border border-purple-200 bg-purple-50/50 p-2 text-xs font-semibold text-slate-800 hover:border-pink-400 dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-100"
          >
            <UserIcon className="h-4 w-4 text-pink-500" />
            <span>Customer</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => quickDemoLogin('seller')}
            className="flex flex-col items-center gap-1 rounded-2xl border border-purple-200 bg-purple-50/50 p-2 text-xs font-semibold text-slate-800 hover:border-pink-400 dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-100"
          >
            <Store className="h-4 w-4 text-purple-500" />
            <span>Demo Seller</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => quickDemoLogin('admin')}
            className="flex flex-col items-center gap-1 rounded-2xl border border-purple-200 bg-purple-50/50 p-2 text-xs font-semibold text-slate-800 hover:border-pink-400 dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-100"
          >
            <Shield className="h-4 w-4 text-violet-500" />
            <span>Demo Admin</span>
          </button>
        </div>

        <div
          data-pet-sound="arf"
          className="mt-3.5 flex rounded-full border border-purple-200 p-1 dark:border-purple-800"
        >
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 rounded-full py-1.5 text-xs font-semibold ${
              mode === 'login'
                ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 rounded-full py-1.5 text-xs font-semibold ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Account Role
            </label>
            <select
              value={role === 'admin' ? 'customer' : role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            >
              <option value="customer">Customer (Pet Owner)</option>
              <option value="seller">
                Seller (Pet Store / Vet / Hotel / Cremation / Cemetery)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Full Name
            </label>
            <input
              type="text"
              required={mode === 'signup'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            />
          </div>

          {mode === 'signup' && role === 'seller' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Happy Paws QC"
                  className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Business Type
                </label>
                <select
                  value={businessCategory}
                  onChange={(e) =>
                    setBusinessCategory(e.target.value as LocatorCategory)
                  }
                  className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                >
                  <option value="Pet Store">Pet Store</option>
                  <option value="Pet Accessories Shop">Pet Accessories Shop</option>
                  <option value="Veterinary Clinic">Veterinary Clinic</option>
                  <option value="Pet Hotel">Pet Hotel</option>
                  <option value="Pet Cremation">Pet Cremation</option>
                  <option value="Pet Cemetery">Pet Cemetery</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              City / Province (Anywhere in the Philippines)
            </label>
            <input
              type="text"
              list="ph-auth-cities"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter your city or province"
              className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            />
            <datalist id="ph-auth-cities">
              {PHILIPPINE_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
          >
            {loading
              ? 'Authenticating...'
              : mode === 'login'
                ? 'Continue'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
};
