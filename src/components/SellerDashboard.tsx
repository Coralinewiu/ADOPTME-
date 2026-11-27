import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Edit3,
  Package,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookingServiceType,
  CommissionRates,
  Order,
  OrderStatus,
  PayoutRequest,
  Product,
  ProductCategory,
  SellerProfile,
  ServiceListing,
  User,
} from '../types';
import { formatPHP } from '../utils/format';

interface SellerDashboardProps {
  user: User;
  sellers: SellerProfile[];
  products: Product[];
  services: ServiceListing[];
  orders: Order[];
  payouts: PayoutRequest[];
  commissionRates: CommissionRates;
  onBackHome: () => void;
  onCreateProduct: (payload: Partial<Product>) => Promise<void>;
  onUpdateProduct: (id: string, payload: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onCreateService: (payload: Partial<ServiceListing>) => Promise<void>;
  onDeleteService: (id: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onRequestPayout: (sellerId: string) => Promise<void>;
}

const IMAGE_PRESETS = [
  {
    label: 'Cat Food Bag',
    url: '/src/assets/images/product_cat_food_premium_1795757486908.jpg',
  },
  {
    label: 'Collar, Leash & Toy',
    url: '/src/assets/images/product_dog_accessories_1795757487771.jpg',
  },
  {
    label: 'Pet Bed & Grooming',
    url: '/src/assets/images/product_pet_grooming_bed_1795757487811.jpg',
  },
  {
    label: 'Litter & Salmon Treats',
    url: '/src/assets/images/product_cat_litter_treats_1795757488449.jpg',
  },
];

const CATEGORIES: ProductCategory[] = [
  'Cat food',
  'Dog food',
  'Treats',
  'Litter',
  'Toys',
  'Collars and leashes',
  'Clothes',
  'Beds',
  'Grooming',
  'Health and vitamins',
];

export const SellerDashboard: React.FC<SellerDashboardProps> = ({
  user,
  sellers,
  products,
  services,
  orders,
  payouts,
  commissionRates,
  onBackHome,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onCreateService,
  onDeleteService,
  onUpdateOrderStatus,
  onRequestPayout,
}) => {
  const seller = useMemo(
    () =>
      sellers.find((s) => s.id === user.sellerId) || sellers[0],
    [sellers, user.sellerId]
  );

  const sellerProducts = useMemo(
    () => products.filter((p) => p.sellerId === seller.id),
    [products, seller.id]
  );
  const sellerServices = useMemo(
    () => services.filter((s) => s.sellerId === seller.id),
    [services, seller.id]
  );

  const sellerOrderLines = useMemo(() => {
    const lines: Array<{
      orderId: string;
      orderNumber: string;
      customerName: string;
      status: OrderStatus;
      createdAt: string;
      itemName: string;
      quantity: number;
      itemTotal: number;
      commission: number;
      payout: number;
    }> = [];

    orders.forEach((order) => {
      order.items.forEach((item) => {
        if (item.sellerId === seller.id) {
          lines.push({
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            status: order.status,
            createdAt: order.createdAt,
            itemName: item.name,
            quantity: item.quantity,
            itemTotal: item.itemTotal,
            commission: item.platformCommission,
            payout: item.sellerPayout,
          });
        }
      });
    });
    return lines;
  }, [orders, seller.id]);

  const metrics = useMemo(() => {
    const gross = sellerOrderLines.reduce((sum, l) => sum + l.itemTotal, 0);
    const commissionPaid = sellerOrderLines.reduce(
      (sum, l) => sum + l.commission,
      0
    );
    const netEarned = sellerOrderLines.reduce((sum, l) => sum + l.payout, 0);
    return { gross, commissionPaid, netEarned };
  }, [sellerOrderLines]);

  const sellerPayouts = useMemo(
    () => payouts.filter((p) => p.sellerId === seller.id),
    [payouts, seller.id]
  );

  // Add/Edit Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [listingKind, setListingKind] = useState<'product' | 'service'>('product');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<ProductCategory>('Cat food');
  const [serviceType, setServiceType] = useState<BookingServiceType>('Grooming');
  const [itemPrice, setItemPrice] = useState('450');
  const [itemStock, setItemStock] = useState('20');
  const [itemImage, setItemImage] = useState(IMAGE_PRESETS[0].url);
  const [itemDesc, setItemDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const openCreateModal = () => {
    setEditingProduct(null);
    setItemName('');
    setItemPrice('450');
    setItemStock('20');
    setItemDesc('');
    setItemImage(IMAGE_PRESETS[0].url);
    setShowAddModal(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setListingKind('product');
    setItemName(prod.name);
    setItemCategory(prod.category);
    setItemPrice(String(prod.price));
    setItemStock(String(prod.stock));
    setItemImage(prod.image);
    setItemDesc(prod.description);
    setShowAddModal(true);
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, {
          name: itemName,
          category: itemCategory,
          price: Number(itemPrice),
          stock: Number(itemStock),
          image: itemImage,
          description: itemDesc,
        });
      } else if (listingKind === 'product') {
        await onCreateProduct({
          sellerId: seller.id,
          name: itemName,
          category: itemCategory,
          price: Number(itemPrice),
          stock: Number(itemStock),
          image: itemImage,
          description: itemDesc,
        });
      } else {
        await onCreateService({
          sellerId: seller.id,
          name: itemName,
          serviceType,
          price: Number(itemPrice),
          durationLabel: '60 mins',
          image: itemImage,
          description: itemDesc,
        });
      }
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  // Chart data: summarize last 5 order lines or sample bars
  const chartBars = useMemo(() => {
    if (sellerOrderLines.length === 0) {
      return [
        { label: 'Mon', gross: 1200, payout: 1080 },
        { label: 'Tue', gross: 1850, payout: 1665 },
        { label: 'Wed', gross: 950, payout: 836 },
      ];
    }
    return sellerOrderLines.slice(0, 6).reverse().map((l) => ({
      label: l.orderNumber.replace('AM-PH-', '#'),
      gross: l.itemTotal,
      payout: l.payout,
    }));
  }, [sellerOrderLines]);

  const maxChartValue = Math.max(...chartBars.map((b) => b.gross), 1000);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-pink-600 dark:text-purple-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Storefront</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Seller Dashboard · {seller.businessName}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {seller.category} · {seller.city} · Account status:{' '}
            <span className="font-semibold capitalize text-emerald-600 dark:text-emerald-400">
              {seller.status}
            </span>{' '}
            · Platform rates: {commissionRates.products}% products /{' '}
            {commissionRates.services}% services
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product / Service</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Gross Sales Total
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
            {formatPHP(metrics.gross)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {sellerOrderLines.length} order items
          </p>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Platform Commission Paid
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-rose-600 font-mono-tabular dark:text-rose-400">
            −{formatPHP(metrics.commissionPaid)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Net earned: {formatPHP(metrics.netEarned)}
          </p>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Available Payout Balance
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-600 font-mono-tabular dark:text-emerald-400">
            {formatPHP(seller.availableBalance)}
          </p>
          <button
            type="button"
            disabled={seller.availableBalance <= 0}
            onClick={() => onRequestPayout(seller.id)}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            <Banknote className="h-3.5 w-3.5" />
            <span>Request payout</span>
          </button>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Withdrawn
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
            {formatPHP(seller.totalWithdrawn)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {sellerPayouts.length} payout request(s)
          </p>
        </div>
      </div>

      {/* Chart + Payout History */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-purple-200/70 bg-white p-6 lg:col-span-8 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Sales vs Net Seller Payout (PHP)
            </h2>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-purple-600 dark:text-purple-300 font-medium">
                ■ Gross Sale
              </span>
              <span className="text-pink-600 dark:text-pink-400 font-medium">
                ■ Net Payout
              </span>
            </div>
          </div>

          <div className="mt-6 flex h-44 items-end gap-4 border-b border-purple-100 pb-2 dark:border-purple-900/50">
            {chartBars.map((bar, idx) => {
              const grossH = Math.max(12, Math.round((bar.gross / maxChartValue) * 140));
              const payoutH = Math.max(10, Math.round((bar.payout / maxChartValue) * 140));
              return (
                <div
                  key={idx}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <div className="flex items-end gap-1.5">
                    <div
                      style={{ height: `${grossH}px` }}
                      title={`Gross: ${formatPHP(bar.gross)}`}
                      className="w-5 rounded-t-lg bg-purple-300 dark:bg-purple-800"
                    />
                    <div
                      style={{ height: `${payoutH}px` }}
                      title={`Net Payout: ${formatPHP(bar.payout)}`}
                      className="w-5 rounded-t-lg bg-gradient-to-t from-[#ec4899] to-[#7c3aed]"
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-purple-200/70 bg-white p-6 lg:col-span-4 dark:border-purple-900/50 dark:bg-[#1B152A]">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Payout History
          </h2>
          {sellerPayouts.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No payouts requested yet. Click &ldquo;Request payout&rdquo; when your
              balance is positive.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {sellerPayouts.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between border-b border-purple-100 pb-2.5 text-xs last:border-none dark:border-purple-900/40"
                >
                  <div>
                    <p className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {formatPHP(pay.amount)}
                    </p>
                    <p className="text-slate-500">{pay.requestedAt}</p>
                  </div>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {pay.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Incoming Orders with Payout Breakdown */}
      <div className="mt-6 rounded-3xl border border-purple-200/70 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          Incoming Orders & Payout Breakdown
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-purple-100 text-slate-500 dark:border-purple-900/50 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Order #</th>
                <th className="py-2.5 pr-4 font-semibold">Customer</th>
                <th className="py-2.5 pr-4 font-semibold">Item</th>
                <th className="py-2.5 pr-4 text-right font-semibold">Item Total</th>
                <th className="py-2.5 pr-4 text-right font-semibold">Commission</th>
                <th className="py-2.5 pr-4 text-right font-semibold">Your Payout</th>
                <th className="py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {sellerOrderLines.map((line, idx) => (
                <tr
                  key={`${line.orderId}-${idx}`}
                  className="border-b border-purple-50 last:border-none dark:border-purple-900/30"
                >
                  <td className="py-3 pr-4 font-mono-tabular font-bold text-slate-900 dark:text-white">
                    {line.orderNumber}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">
                    {line.customerName}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">
                    {line.quantity}× {line.itemName}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular">
                    {formatPHP(line.itemTotal)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular text-rose-600 dark:text-rose-400">
                    −{formatPHP(line.commission)}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400">
                    {formatPHP(line.payout)}
                  </td>
                  <td className="py-3">
                    <select
                      value={line.status}
                      onChange={(e) =>
                        onUpdateOrderStatus(
                          line.orderId,
                          e.target.value as OrderStatus
                        )
                      }
                      aria-label={`Order status for ${line.orderNumber}`}
                      className="rounded-lg border border-purple-200 bg-purple-50/50 px-2 py-1 text-xs font-semibold text-slate-800 dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    >
                      <option value="Placed">Placed</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Out for delivery">Out for delivery</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Catalog Manager: Products & Services */}
      <div className="mt-6 rounded-3xl border border-purple-200/70 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Your Listings ({sellerProducts.length} products · {sellerServices.length} services)
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sellerProducts.map((prod) => (
            <div
              key={prod.id}
              className="flex items-center gap-3 rounded-2xl border border-purple-100 p-3 dark:border-purple-900/50 dark:bg-[#241C38]"
            >
              <img
                src={prod.image}
                alt={prod.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-purple-600 dark:text-purple-300">
                  {prod.category} · Stock: {prod.stock}
                </p>
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {prod.name}
                </p>
                <p className="font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {formatPHP(prod.price)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditModal(prod)}
                  aria-label={`Edit ${prod.name}`}
                  className="p-1.5 text-slate-500 hover:text-purple-600"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteProduct(prod.id)}
                  aria-label={`Delete ${prod.name}`}
                  className="p-1.5 text-slate-500 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {sellerServices.map((srv) => (
            <div
              key={srv.id}
              className="flex items-center gap-3 rounded-2xl border border-purple-100 p-3 dark:border-purple-900/50 dark:bg-[#241C38]"
            >
              <img
                src={srv.image}
                alt={srv.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-pink-600 dark:text-pink-400">
                  Service · {srv.serviceType}
                </p>
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {srv.name}
                </p>
                <p className="font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {formatPHP(srv.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteService(srv.id)}
                aria-label={`Delete ${srv.name}`}
                className="p-1.5 text-slate-500 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Listing Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveListing}
            className="relative w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              aria-label="Close listing modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingProduct ? 'Edit Product' : 'Add Product or Service'}
            </h3>

            {!editingProduct && (
              <div className="mt-3 flex rounded-full border border-purple-200 p-1 dark:border-purple-800">
                <button
                  type="button"
                  onClick={() => setListingKind('product')}
                  className={`flex-1 rounded-full py-1.5 text-xs font-semibold ${
                    listingKind === 'product'
                      ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Product ({commissionRates.products}% fee)
                </button>
                <button
                  type="button"
                  onClick={() => setListingKind('service')}
                  className={`flex-1 rounded-full py-1.5 text-xs font-semibold ${
                    listingKind === 'service'
                      ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Service ({commissionRates.services}% fee)
                </button>
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Organic Tuna Cat Treats (100g)"
                  className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Category
                  </label>
                  {listingKind === 'product' ? (
                    <select
                      value={itemCategory}
                      onChange={(e) =>
                        setItemCategory(e.target.value as ProductCategory)
                      }
                      className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-2.5 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={serviceType}
                      onChange={(e) =>
                        setServiceType(e.target.value as BookingServiceType)
                      }
                      className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-2.5 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    >
                      <option value="Vet check-up">Vet check-up</option>
                      <option value="Grooming">Grooming</option>
                      <option value="Pet hotel stay">Pet hotel stay</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Price (PHP ₱)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm font-mono-tabular text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {listingKind === 'product' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Stock Qty
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={itemStock}
                      onChange={(e) => setItemStock(e.target.value)}
                      className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm font-mono-tabular text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    />
                  </div>
                )}

                <div className={listingKind === 'service' ? 'col-span-2' : ''}>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Photo Preset
                  </label>
                  <select
                    value={itemImage}
                    onChange={(e) => setItemImage(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-2.5 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Highlights, ingredients, or service inclusions..."
                  className="w-full rounded-xl border border-purple-200 bg-purple-50/40 p-2.5 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white"
            >
              {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Publish Listing'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
