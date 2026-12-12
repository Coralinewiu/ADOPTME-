import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CommissionRates,
  LocatorCategory,
  Order,
  Place,
  Product,
  SellerProfile,
} from '../types';
import {
  formatPHP,
  getCityCoordinates,
  PHILIPPINE_CITIES,
} from '../utils/format';
import { LocationPinPicker } from './LocationPinPicker';

interface AdminDashboardProps {
  sellers: SellerProfile[];
  places: Place[];
  products: Product[];
  orders: Order[];
  commissionRates: CommissionRates;
  onBackHome: () => void;
  onUpdateSellerStatus: (
    sellerId: string,
    status: 'approved' | 'rejected'
  ) => Promise<void>;
  onSaveCommissionRates: (rates: CommissionRates) => Promise<void>;
  onSavePlace: (payload: {
    id?: string;
    name: string;
    category: LocatorCategory;
    city: string;
    address: string;
    phone: string;
    hoursLabel: string;
    is24Hours: boolean;
    lat: number;
    lng: number;
    sellerId?: string;
  }) => Promise<void>;
  onDeletePlace: (placeId: string) => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  sellers,
  places,
  orders,
  commissionRates,
  onBackHome,
  onUpdateSellerStatus,
  onSaveCommissionRates,
  onSavePlace,
  onDeletePlace,
}) => {
  const [prodRate, setProdRate] = useState(String(commissionRates.products));
  const [srvRate, setSrvRate] = useState(String(commissionRates.services));
  const [adoptRate, setAdoptRate] = useState(String(commissionRates.adoption));
  const [savingRates, setSavingRates] = useState(false);

  // Location Modal State
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState<string | undefined>(undefined);
  const [linkedSellerId, setLinkedSellerId] = useState<string | undefined>(undefined);
  const [locName, setLocName] = useState('');
  const [locCategory, setLocCategory] = useState<LocatorCategory>('Veterinary Clinic');
  const [locCity, setLocCity] = useState('Manila');
  const [locAddress, setLocAddress] = useState('');
  const [locPhone, setLocPhone] = useState('+63 917 800 1234');
  const [locHours, setLocHours] = useState('9:00 AM – 8:00 PM');
  const [loc24Hours, setLoc24Hours] = useState(false);
  const [locLat, setLocLat] = useState('14.5995');
  const [locLng, setLocLng] = useState('120.9842');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [savingLoc, setSavingLoc] = useState(false);

  const openNewPlaceModal = () => {
    setEditingPlaceId(undefined);
    setLinkedSellerId(undefined);
    setLocName('');
    setLocCategory('Veterinary Clinic');
    setLocCity('Manila');
    setLocAddress('');
    setLocPhone('+63 917 800 1234');
    setLocHours('9:00 AM – 8:00 PM');
    setLoc24Hours(false);
    setLocLat('14.5995');
    setLocLng('120.9842');
    setShowLocationModal(true);
  };

  const openEditPlaceModal = (place: Place) => {
    setEditingPlaceId(place.id);
    setLinkedSellerId(place.sellerId);
    setLocName(place.name);
    setLocCategory(place.category);
    setLocCity(place.city);
    setLocAddress(place.address);
    setLocPhone(place.phone);
    setLocHours(place.hoursLabel);
    setLoc24Hours(place.is24Hours);
    setLocLat(String(place.lat));
    setLocLng(String(place.lng));
    setShowLocationModal(true);
  };

  const openSellerLocationModal = (seller: SellerProfile) => {
    const existing = places.find((p) => p.sellerId === seller.id);
    if (existing) {
      openEditPlaceModal(existing);
      return;
    }
    const coords = getCityCoordinates(seller.city);
    setEditingPlaceId(undefined);
    setLinkedSellerId(seller.id);
    setLocName(seller.businessName);
    setLocCategory(seller.category);
    setLocCity(seller.city);
    setLocAddress(`${seller.city}, Philippines`);
    setLocPhone('+63 917 800 1234');
    setLocHours('9:00 AM – 8:00 PM');
    setLoc24Hours(false);
    setLocLat(String(coords.lat));
    setLocLng(String(coords.lng));
    setShowLocationModal(true);
  };

  const handleUseAdminGps = () => {
    if (!navigator.geolocation) {
      const c = getCityCoordinates(locCity);
      setLocLat(String(c.lat));
      setLocLng(String(c.lng));
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocLat(pos.coords.latitude.toFixed(5));
        setLocLng(pos.coords.longitude.toFixed(5));
        setGpsLoading(false);
      },
      () => {
        const c = getCityCoordinates(locCity);
        setLocLat(String(c.lat));
        setLocLng(String(c.lng));
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLoc(true);
    try {
      await onSavePlace({
        id: editingPlaceId,
        sellerId: linkedSellerId,
        name: locName,
        category: locCategory,
        city: locCity,
        address: locAddress,
        phone: locPhone,
        hoursLabel: locHours,
        is24Hours: loc24Hours,
        lat: Number(locLat) || getCityCoordinates(locCity).lat,
        lng: Number(locLng) || getCityCoordinates(locCity).lng,
      });
      setShowLocationModal(false);
    } finally {
      setSavingLoc(false);
    }
  };

  const stats = useMemo(() => {
    const totalSales = orders.reduce((sum, o) => sum + o.subtotal, 0);
    const totalCommission = orders.reduce((sum, o) => sum + o.totalCommission, 0);
    const approvedSellers = sellers.filter((s) => s.status === 'approved').length;
    const pendingSellers = sellers.filter((s) => s.status === 'pending').length;

    // Top Sellers by Gross Sales
    const sellerMap: Record<string, { name: string; sales: number; commission: number }> = {};
    const productMap: Record<string, { name: string; sales: number; qty: number }> = {};

    orders.forEach((ord) => {
      ord.items.forEach((item) => {
        if (!sellerMap[item.sellerId]) {
          sellerMap[item.sellerId] = {
            name: item.sellerName,
            sales: 0,
            commission: 0,
          };
        }
        sellerMap[item.sellerId].sales += item.itemTotal;
        sellerMap[item.sellerId].commission += item.platformCommission;

        if (!productMap[item.itemId]) {
          productMap[item.itemId] = {
            name: item.name,
            sales: 0,
            qty: 0,
          };
        }
        productMap[item.itemId].sales += item.itemTotal;
        productMap[item.itemId].qty += item.quantity;
      });
    });

    const topSellers = Object.values(sellerMap)
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
    const topProducts = Object.values(productMap)
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);

    return {
      totalSales,
      totalCommission,
      approvedSellers,
      pendingSellers,
      topSellers,
      topProducts,
    };
  }, [orders, sellers]);

  const maxSellerSales = Math.max(...stats.topSellers.map((s) => s.sales), 1);

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRates(true);
    try {
      await onSaveCommissionRates({
        products: Number(prodRate),
        services: Number(srvRate),
        adoption: Number(adoptRate),
      });
    } finally {
      setSavingRates(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-pink-600 dark:text-purple-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Storefront</span>
      </button>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Platform Admin Console
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Monitor GMV, platform commissions, seller approvals, and marketplace locations.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewPlaceModal}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          <span>Add Location</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500">Total Marketplace Sales</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
            {formatPHP(stats.totalSales)}
          </p>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500">Total Commission Earned</p>
          <p className="mt-2 font-display text-2xl font-extrabold bg-gradient-to-r from-[#ec4899] to-[#7c3aed] bg-clip-text text-transparent font-mono-tabular">
            {formatPHP(stats.totalCommission)}
          </p>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500">Total Orders</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
            {orders.length}
          </p>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500">Sellers</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
            {stats.approvedSellers} active · {stats.pendingSellers} pending
          </p>
        </div>
      </div>

      {/* Charts: Top Sellers & Top Products */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-purple-200/70 bg-white p-6 lg:col-span-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Top Sellers (Sales & Commission)
          </h2>
          <div className="mt-4 space-y-4">
            {stats.topSellers.map((s) => {
              const widthPct = Math.max(8, Math.round((s.sales / maxSellerSales) * 100));
              return (
                <div key={s.name}>
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {s.name}
                    </span>
                    <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                      {formatPHP(s.sales)} · Fee {formatPHP(s.commission)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-purple-100 dark:bg-purple-950/60">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-6 lg:col-span-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Top Products & Services
          </h2>
          <div className="mt-4 space-y-3">
            {stats.topProducts.map((p, i) => (
              <div
                key={p.name}
                className="flex items-center justify-between border-b border-purple-50 pb-2.5 text-xs last:border-none dark:border-purple-900/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-tabular font-bold text-purple-500">
                    0{i + 1}
                  </span>
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                    {p.name}
                  </span>
                </div>
                <span className="shrink-0 font-mono-tabular font-bold text-slate-900 dark:text-white">
                  {p.qty} sold · {formatPHP(p.sales)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Commission Editor + Seller Approvals */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveRates}
          className="rounded-3xl border border-purple-200/70 bg-white p-6 lg:col-span-5 dark:border-purple-900/50 dark:bg-[#1B152A]"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Commission Rate Settings
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Configure platform percentage deducted from each order category.
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Marketplace Products (%)
              </label>
              <input
                type="number"
                min="0"
                max="35"
                value={prodRate}
                onChange={(e) => setProdRate(e.target.value)}
                className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm font-mono-tabular text-slate-900 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Services & Bookings (%)
              </label>
              <input
                type="number"
                min="0"
                max="35"
                value={srvRate}
                onChange={(e) => setSrvRate(e.target.value)}
                className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm font-mono-tabular text-slate-900 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Adoption Listings (%)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={adoptRate}
                onChange={(e) => setAdoptRate(e.target.value)}
                className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm font-mono-tabular text-slate-900 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingRates}
            className="mt-5 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-xs font-semibold text-white"
          >
            {savingRates ? 'Saving...' : 'Save Commission Rates'}
          </button>
        </form>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-6 lg:col-span-7 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Seller Onboarding & Approvals
          </h2>
          <div className="mt-4 space-y-3">
            {sellers.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-100 p-3.5 dark:border-purple-900/50 dark:bg-[#241C38]"
              >
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {s.businessName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {s.ownerName} · {s.category} · {s.city} ·{' '}
                    <span
                      className={`font-semibold capitalize ${
                        s.status === 'approved'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : s.status === 'pending'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {s.status}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openSellerLocationModal(s)}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:border-pink-400 dark:border-purple-700 dark:text-purple-200"
                  >
                    <MapPin className="h-3.5 w-3.5 text-pink-500" />
                    <span>Set Location</span>
                  </button>
                  {s.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onUpdateSellerStatus(s.id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {s.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => onUpdateSellerStatus(s.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* All Platform Orders Ledger */}
      <div className="mt-6 rounded-3xl border border-purple-200/70 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          All Platform Orders & Commission Ledger
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 text-slate-500 dark:border-purple-900/50">
                <th className="py-2.5 pr-4 font-semibold">Order #</th>
                <th className="py-2.5 pr-4 font-semibold">Customer</th>
                <th className="py-2.5 pr-4 font-semibold">Payment</th>
                <th className="py-2.5 pr-4 text-right font-semibold">Subtotal</th>
                <th className="py-2.5 pr-4 text-right font-semibold">Platform Fee</th>
                <th className="py-2.5 pr-4 text-right font-semibold">Seller Payout</th>
                <th className="py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr
                  key={ord.id}
                  className="border-b border-purple-50 last:border-none dark:border-purple-900/30"
                >
                  <td className="py-3 pr-4 font-mono-tabular font-bold text-slate-900 dark:text-white">
                    {ord.orderNumber}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">
                    {ord.customerName} ({ord.city})
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                    {ord.paymentMethod}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular">
                    {formatPHP(ord.subtotal)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular font-bold text-pink-600 dark:text-pink-400">
                    {formatPHP(ord.totalCommission)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatPHP(ord.totalSellerPayout)}
                  </td>
                  <td className="py-3 font-semibold text-slate-800 dark:text-slate-200">
                    {ord.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Locator Pins & Places Manager */}
      <div className="mt-6 rounded-3xl border border-purple-200/70 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Locator Map Places ({places.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Add or edit clinics, pet stores, hotels, cremations, and pet cemeteries across the Philippines.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewPlaceModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50/80 px-4 py-2 text-xs font-semibold text-purple-800 hover:border-pink-400 dark:border-purple-700 dark:bg-[#241C38] dark:text-purple-200"
          >
            <MapPin className="h-3.5 w-3.5 text-pink-500" />
            <span>Pin New Location</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((pl) => (
            <div
              key={pl.id}
              className="flex items-start justify-between gap-3 rounded-2xl border border-purple-100 p-3.5 dark:border-purple-900/50 dark:bg-[#241C38]"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-300">
                  {pl.category} · {pl.city}
                </p>
                <p className="truncate font-display text-xs font-bold text-slate-900 dark:text-white">
                  {pl.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {pl.address}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditPlaceModal(pl)}
                  aria-label={`Edit ${pl.name} location`}
                  className="p-1.5 text-slate-500 hover:text-purple-600"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePlace(pl.id)}
                  aria-label={`Delete ${pl.name}`}
                  className="p-1.5 text-slate-500 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Admin Add / Edit Location Modal */}
      {showLocationModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveLocation}
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setShowLocationModal(false)}
              aria-label="Close location modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingPlaceId ? 'Update Location' : 'Add Pet Care Location'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pin a clinic, store, hotel, adoption center, cremation, or pet cemetery on the map.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Place / Business Name
                </label>
                <input
                  type="text"
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder="e.g. Peaceful Paws Pet Cemetery"
                  className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Category
                  </label>
                  <select
                    value={locCategory}
                    onChange={(e) => setLocCategory(e.target.value as LocatorCategory)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-2.5 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  >
                    <option value="Veterinary Clinic">Veterinary Clinic</option>
                    <option value="Pet Hotel">Pet Hotel</option>
                    <option value="Adoption Center">Adoption Center</option>
                    <option value="Pet Cremation">Pet Cremation</option>
                    <option value="Pet Cemetery">Pet Cemetery</option>
                    <option value="Pet Store">Pet Store</option>
                    <option value="Pet Accessories Shop">Pet Accessories Shop</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    City / Municipality
                  </label>
                  <input
                    type="text"
                    list="ph-admin-cities"
                    required
                    value={locCity}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLocCity(val);
                      const c = getCityCoordinates(val);
                      setLocLat(String(c.lat));
                      setLocLng(String(c.lng));
                    }}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                  <datalist id="ph-admin-cities">
                    {PHILIPPINE_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Street Address / Barangay
                </label>
                <input
                  type="text"
                  required
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  placeholder="Enter street address and city"
                  className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={locPhone}
                    onChange={(e) => setLocPhone(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Operating Hours
                  </label>
                  <input
                    type="text"
                    value={locHours}
                    disabled={loc24Hours}
                    onChange={(e) => setLocHours(e.target.value)}
                    placeholder="8:00 AM – 6:00 PM"
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-xs text-slate-900 focus:outline-none disabled:opacity-50 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={loc24Hours}
                  onChange={(e) => setLoc24Hours(e.target.checked)}
                  className="h-4 w-4 rounded border-purple-300 text-pink-600 focus:ring-pink-500"
                />
                <span>Open 24 Hours (Emergency / 24/7 Care)</span>
              </label>

              <LocationPinPicker
                lat={Number(locLat) || getCityCoordinates(locCity).lat}
                lng={Number(locLng) || getCityCoordinates(locCity).lng}
                gpsLoading={gpsLoading}
                onUseGps={handleUseAdminGps}
                onChange={({ lat, lng }) => {
                  setLocLat(String(lat));
                  setLocLng(String(lng));
                }}
              />
            </div>

            <button
              type="submit"
              disabled={savingLoc}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {savingLoc ? 'Saving Location...' : editingPlaceId ? 'Update Location' : 'Publish Location'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
