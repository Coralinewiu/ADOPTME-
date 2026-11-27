import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import type {
  CommissionRates,
  Order,
  Product,
  SellerProfile,
} from '../types';
import { formatPHP } from '../utils/format';

interface AdminDashboardProps {
  sellers: SellerProfile[];
  products: Product[];
  orders: Order[];
  commissionRates: CommissionRates;
  onBackHome: () => void;
  onUpdateSellerStatus: (
    sellerId: string,
    status: 'approved' | 'rejected'
  ) => Promise<void>;
  onSaveCommissionRates: (rates: CommissionRates) => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  sellers,
  orders,
  commissionRates,
  onBackHome,
  onUpdateSellerStatus,
  onSaveCommissionRates,
}) => {
  const [prodRate, setProdRate] = useState(String(commissionRates.products));
  const [srvRate, setSrvRate] = useState(String(commissionRates.services));
  const [adoptRate, setAdoptRate] = useState(String(commissionRates.adoption));
  const [savingRates, setSavingRates] = useState(false);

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
            Monitor GMV, platform commissions, seller approvals, and marketplace orders.
          </p>
        </div>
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

                <div className="flex items-center gap-2">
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
    </div>
  );
};
