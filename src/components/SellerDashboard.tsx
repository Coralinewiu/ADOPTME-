import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  MapPin,
  Plus,
  Receipt,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type {
  BookingServiceType,
  CommissionRates,
  LocatorCategory,
  Order,
  OrderStatus,
  PayoutMethod,
  PayoutRequest,
  Place,
  Product,
  ProductCategory,
  SellerProfile,
  ServiceListing,
  User,
} from '../types';
import {
  formatPHP,
  getCityCoordinates,
  PHILIPPINE_CITIES,
} from '../utils/format';
import { LocationPinPicker } from './LocationPinPicker';

interface SellerDashboardProps {
  user: User;
  sellers: SellerProfile[];
  places: Place[];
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
  onRequestPayout: (payload: {
    sellerId: string;
    payoutMethod: PayoutMethod;
    accountName: string;
    accountNumber: string;
  }) => Promise<PayoutRequest | null>;
  onUpdateLocation: (payload: {
    sellerId: string;
    category: LocatorCategory;
    city: string;
    address: string;
    phone: string;
    hoursLabel: string;
    is24Hours: boolean;
    lat: number;
    lng: number;
  }) => Promise<void>;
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
  places,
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
  onUpdateLocation,
}) => {
  const seller = useMemo(
    () =>
      sellers.find((s) => s.id === user.sellerId) || sellers[0],
    [sellers, user.sellerId]
  );

  const sellerPlace = useMemo(
    () => places.find((pl) => pl.sellerId === seller.id),
    [places, seller.id]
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

  // Payout Modal State
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutStep, setPayoutStep] = useState<'form' | 'receipt'>('form');
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('GCash');
  const [payoutAccountName, setPayoutAccountName] = useState(seller.businessName);
  const [payoutAccountNumber, setPayoutAccountNumber] = useState('0917 880 1122');
  const [payoutSubmitting, setPayoutSubmitting] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [activePayoutReceipt, setActivePayoutReceipt] =
    useState<PayoutRequest | null>(null);

  const openPayoutModal = () => {
    setPayoutAccountName(seller.businessName);
    setPayoutError(null);
    setPayoutStep('form');
    setActivePayoutReceipt(null);
    setShowPayoutModal(true);
  };

  const openPastPayoutReceipt = (payout: PayoutRequest) => {
    setActivePayoutReceipt(payout);
    setPayoutStep('receipt');
    setShowPayoutModal(true);
  };

  const handleConfirmPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutAccountName.trim() || !payoutAccountNumber.trim()) {
      setPayoutError('Please enter your account holder name and number.');
      return;
    }
    setPayoutSubmitting(true);
    setPayoutError(null);
    try {
      const created = await onRequestPayout({
        sellerId: seller.id,
        payoutMethod,
        accountName: payoutAccountName.trim(),
        accountNumber: payoutAccountNumber.trim(),
      });
      if (!created) {
        setPayoutError('Could not process payout request. Please try again.');
        return;
      }
      setActivePayoutReceipt(created);
      setPayoutStep('receipt');
    } catch {
      setPayoutError('Could not process payout request. Please try again.');
    } finally {
      setPayoutSubmitting(false);
    }
  };

  const handleDownloadPayoutReceipt = (payout: PayoutRequest) => {
    const refNo = payout.referenceNumber || payout.id.toUpperCase();
    const lines = [
      '========================================',
      '        ADOPT ME PHILIPPINES',
      '        SELLER PAYOUT RECEIPT',
      '========================================',
      `Receipt Ref: ${refNo}`,
      `Date:        ${payout.requestedAt}`,
      `Seller:      ${payout.sellerName}`,
      `Method:      ${payout.payoutMethod || 'GCash'}`,
      `Account:     ${payout.accountName || payout.sellerName}${
        payout.accountNumber ? ` (${payout.accountNumber})` : ''
      }`,
      `Status:      ${payout.status}`,
      '----------------------------------------',
      `NET PAYOUT:  ${formatPHP(payout.amount)}`,
      '========================================',
      'Salamat for partnering with Adopt Me PH!',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AdoptMe-Payout-${refNo}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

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
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const [itemDesc, setItemDesc] = useState('');
  const [saving, setSaving] = useState(false);

  // Location Modal State
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locCategory, setLocCategory] = useState<LocatorCategory>(seller.category);
  const [locCity, setLocCity] = useState(sellerPlace?.city || seller.city);
  const [locAddress, setLocAddress] = useState(
    sellerPlace?.address || `${seller.city}, Philippines`
  );
  const [locPhone, setLocPhone] = useState(sellerPlace?.phone || '+63 917 800 1234');
  const [locHours, setLocHours] = useState(
    sellerPlace?.hoursLabel || '9:00 AM – 8:00 PM'
  );
  const [loc24Hours, setLoc24Hours] = useState(Boolean(sellerPlace?.is24Hours));
  const [locLat, setLocLat] = useState(
    String(sellerPlace?.lat ?? getCityCoordinates(seller.city).lat)
  );
  const [locLng, setLocLng] = useState(
    String(sellerPlace?.lng ?? getCityCoordinates(seller.city).lng)
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [savingLoc, setSavingLoc] = useState(false);

  const openLocationModal = () => {
    const cityVal = sellerPlace?.city || seller.city;
    const coords = sellerPlace
      ? { lat: sellerPlace.lat, lng: sellerPlace.lng }
      : getCityCoordinates(cityVal);
    setLocCategory(sellerPlace?.category || seller.category);
    setLocCity(cityVal);
    setLocAddress(sellerPlace?.address || `${cityVal}, Philippines`);
    setLocPhone(sellerPlace?.phone || '+63 917 800 1234');
    setLocHours(sellerPlace?.hoursLabel || '9:00 AM – 8:00 PM');
    setLoc24Hours(Boolean(sellerPlace?.is24Hours));
    setLocLat(String(coords.lat));
    setLocLng(String(coords.lng));
    setShowLocationModal(true);
  };

  const handleUseSellerGps = () => {
    if (!navigator.geolocation) {
      const coords = getCityCoordinates(locCity);
      setLocLat(String(coords.lat));
      setLocLng(String(coords.lng));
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
        const coords = getCityCoordinates(locCity);
        setLocLat(String(coords.lat));
        setLocLng(String(coords.lng));
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLoc(true);
    try {
      await onUpdateLocation({
        sellerId: seller.id,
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

  const openCreateModal = () => {
    setEditingProduct(null);
    setItemName('');
    setItemPrice('450');
    setItemStock('20');
    setItemDesc('');
    setItemImage(IMAGE_PRESETS[0].url);
    setUploadedFileName('');
    setUploadError('');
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
    setUploadedFileName('');
    setUploadError('');
    setItemDesc(prod.description);
    setShowAddModal(true);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    setUploadError('');
    setUploadedFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setItemImage(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          setItemImage(dataUrl);
        }
      };
      img.onerror = () => setItemImage(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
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
            {seller.category} · {seller.city}
            {sellerPlace ? ` (${sellerPlace.address})` : ''} · Account status:{' '}
            <span
              className={`font-semibold capitalize ${
                seller.status === 'approved'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : seller.status === 'pending'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {seller.status}
            </span>{' '}
            · Platform rates: {commissionRates.products}% products /{' '}
            {commissionRates.services}% services
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={seller.status === 'rejected'}
            onClick={openLocationModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-purple-300 bg-purple-50/90 px-4 py-2.5 text-xs font-semibold text-purple-800 shadow-sm hover:border-pink-400 disabled:opacity-40 dark:border-purple-700 dark:bg-[#241C38] dark:text-purple-200"
          >
            <MapPin className="h-4 w-4 text-pink-500" />
            <span>{sellerPlace ? 'Update Location' : 'Set Location'}</span>
          </button>
          <button
            type="button"
            disabled={seller.status === 'rejected'}
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product / Service</span>
          </button>
        </div>
      </div>

      {seller.status === 'rejected' && (
        <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          Your business account has been rejected by the platform admin. Your products,
          services, and locator storefront are currently hidden from customers, and adding
          new listings is disabled.
        </div>
      )}

      {seller.status === 'pending' && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
          Your business account is pending admin approval. Your listings are hidden from
          customers until approved.
        </div>
      )}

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
            onClick={openPayoutModal}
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
                  className="flex items-center justify-between gap-2 border-b border-purple-100 pb-2.5 text-xs last:border-none dark:border-purple-900/40"
                >
                  <div className="min-w-0">
                    <p className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {formatPHP(pay.amount)}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {pay.requestedAt}
                      {pay.payoutMethod ? ` · ${pay.payoutMethod}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {pay.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => openPastPayoutReceipt(pay)}
                      className="inline-flex items-center gap-1 rounded-full border border-pink-200 bg-pink-50 px-2.5 py-1 text-[11px] font-semibold text-pink-700 hover:bg-pink-100 dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300"
                    >
                      <Receipt className="h-3 w-3" />
                      <span>Receipt</span>
                    </button>
                  </div>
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
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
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
              <div
                data-pet-sound="arf"
                className="mt-3 flex rounded-full border border-purple-200 p-1 dark:border-purple-800"
              >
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
                  <label
                    htmlFor="listing-photo-upload"
                    className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Upload Photo
                  </label>
                  <div className="flex items-center gap-2.5">
                    <img
                      src={itemImage}
                      alt="Listing preview"
                      referrerPolicy="no-referrer"
                      className="h-10 w-12 shrink-0 rounded-lg border border-purple-200 object-cover dark:border-purple-800"
                    />
                    <label
                      htmlFor="listing-photo-upload"
                      className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-purple-300 bg-purple-50/40 px-2.5 text-xs font-semibold text-purple-700 hover:border-pink-400 hover:bg-pink-50/40 transition-colors dark:border-purple-700 dark:bg-[#241C38] dark:text-purple-200"
                    >
                      <Upload className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {uploadedFileName || 'Choose image'}
                      </span>
                    </label>
                    <input
                      id="listing-photo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="sr-only"
                    />
                  </div>
                  {uploadError && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {uploadError}
                    </p>
                  )}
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
      {/* Seller Location Modal */}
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
              Set Business Location & Map Pin
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pin {seller.businessName} on the Pet Care Locator map anywhere in the
              Philippines.
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Business Category
                  </label>
                  <select
                    value={locCategory}
                    onChange={(e) => setLocCategory(e.target.value as LocatorCategory)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-2.5 text-xs text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  >
                    <option value="Pet Store">Pet Store</option>
                    <option value="Pet Accessories Shop">Pet Accessories Shop</option>
                    <option value="Veterinary Clinic">Veterinary Clinic</option>
                    <option value="Pet Hotel">Pet Hotel</option>
                    <option value="Adoption Center">Adoption Center</option>
                    <option value="Pet Cremation">Pet Cremation</option>
                    <option value="Pet Cemetery">Pet Cemetery</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    City / Municipality
                  </label>
                  <input
                    type="text"
                    list="ph-seller-cities"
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
                  <datalist id="ph-seller-cities">
                    {PHILIPPINE_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Full Street Address / Barangay
                </label>
                <input
                  type="text"
                  required
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  placeholder="e.g. 214 Katipunan Ave, Loyola Heights"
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
                    placeholder="9:00 AM – 8:00 PM"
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
                onUseGps={handleUseSellerGps}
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
              {savingLoc ? 'Saving Location...' : 'Save Business Location'}
            </button>
          </form>
        </div>
      )}

      {/* Seller Payout Method & Receipt Modal */}
      {showPayoutModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Seller payout request and receipt"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]">
            <button
              type="button"
              onClick={() => setShowPayoutModal(false)}
              aria-label="Close payout modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 hover:text-slate-900 dark:border-purple-800 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>

            {payoutStep === 'receipt' && activePayoutReceipt ? (
              <div className="space-y-4">
                <div className="flex flex-col items-center rounded-2xl border border-pink-200 bg-gradient-to-br from-pink-100/90 via-purple-50 to-pink-50 p-4 text-center dark:border-pink-900/50 dark:from-pink-950/40 dark:via-purple-950/40 dark:to-[#1B152A]">
                  <CheckCircle2 className="h-10 w-10 text-pink-500" />
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                    Payout Request Confirmed!
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    Ref:{' '}
                    <span className="font-mono-tabular font-bold text-purple-700 dark:text-pink-300">
                      {activePayoutReceipt.referenceNumber || activePayoutReceipt.id.toUpperCase()}
                    </span>
                  </p>
                </div>

                {/* Official Payout Receipt */}
                <div className="rounded-2xl border-2 border-dashed border-pink-300/90 bg-[#FFF9FE] p-4 text-xs shadow-sm dark:border-pink-800/70 dark:bg-[#1E1430]">
                  <div className="flex items-center justify-between border-b border-dashed border-purple-200 pb-3 dark:border-purple-800">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-pink-500" />
                      <div>
                        <p className="font-display text-xs font-extrabold uppercase tracking-wider text-purple-800 dark:text-pink-300">
                          Adopt Me Payout Receipt
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {activePayoutReceipt.requestedAt}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {activePayoutReceipt.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 border-b border-dashed border-purple-200 pb-3 text-[11px] dark:border-purple-800">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Seller</span>
                      <span className="font-semibold text-right text-slate-900 dark:text-white">
                        {activePayoutReceipt.sellerName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Payout Method</span>
                      <span className="font-semibold text-right text-slate-900 dark:text-white">
                        {activePayoutReceipt.payoutMethod || 'GCash'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Account Name</span>
                      <span className="text-right text-slate-800 dark:text-slate-200">
                        {activePayoutReceipt.accountName || activePayoutReceipt.sellerName}
                      </span>
                    </div>
                    {activePayoutReceipt.accountNumber && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">Account / Mobile</span>
                        <span className="font-mono-tabular text-right text-slate-800 dark:text-slate-200">
                          {activePayoutReceipt.accountNumber}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Ref No.</span>
                      <span className="font-mono-tabular text-right text-slate-700 dark:text-slate-300">
                        {activePayoutReceipt.referenceNumber || activePayoutReceipt.id.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-between text-sm font-extrabold text-purple-900 dark:text-pink-200">
                    <span>Net Payout</span>
                    <span className="font-mono-tabular">
                      {formatPHP(activePayoutReceipt.amount)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadPayoutReceipt(activePayoutReceipt)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-pink-300 bg-pink-50 py-2.5 text-xs font-semibold text-pink-700 hover:bg-pink-100 transition-colors dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Save Payout Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPayoutModal(false)}
                    className="w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmPayout} className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Request Seller Payout
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Choose how you want to receive your earnings for {seller.businessName}.
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Available Balance to Withdraw
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-extrabold text-emerald-700 font-mono-tabular dark:text-emerald-300">
                    {formatPHP(seller.availableBalance)}
                  </p>
                </div>

                {payoutError && (
                  <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    {payoutError}
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Payout Method
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'GCash', label: 'GCash', icon: Smartphone },
                        { id: 'Maya', label: 'Maya', icon: Wallet },
                        { id: 'Bank Transfer', label: 'Bank', icon: Building2 },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPayoutMethod(id);
                          if (id === 'Bank Transfer' && payoutAccountNumber === '0917 880 1122') {
                            setPayoutAccountNumber('BPI • 1234 5678 90');
                          } else if (id !== 'Bank Transfer' && payoutAccountNumber.includes('BPI')) {
                            setPayoutAccountNumber('0917 880 1122');
                          }
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-semibold transition-colors ${
                          payoutMethod === id
                            ? 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300'
                            : 'border-purple-200 text-slate-700 dark:border-purple-800 dark:text-slate-200'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Account Holder / Business Name
                    </label>
                    <input
                      type="text"
                      required
                      value={payoutAccountName}
                      onChange={(e) => setPayoutAccountName(e.target.value)}
                      className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {payoutMethod === 'Bank Transfer'
                        ? 'Bank Name & Account Number'
                        : `${payoutMethod} Mobile Number`}
                    </label>
                    <input
                      type="text"
                      required
                      value={payoutAccountNumber}
                      onChange={(e) => setPayoutAccountNumber(e.target.value)}
                      placeholder={
                        payoutMethod === 'Bank Transfer'
                          ? 'e.g. BPI • 1234 5678 90'
                          : 'e.g. 0917 880 1122'
                      }
                      className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    />
                  </div>
                </div>

                <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>
                    Simulated payout settlement — a receipt with reference number will be generated immediately.
                  </span>
                </p>

                <button
                  type="submit"
                  disabled={payoutSubmitting}
                  className="w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
                >
                  {payoutSubmitting
                    ? 'Processing Payout...'
                    : `Confirm Payout · ${formatPHP(seller.availableBalance)}`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
