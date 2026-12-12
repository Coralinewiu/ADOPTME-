import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Minus,
  PawPrint,
  Plus,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import type {
  Product,
  ProductCategory,
  Review,
  ServiceListing,
} from '../types';
import { calculateDistanceKm, CITY_COORDINATES, formatPHP } from '../utils/format';

interface MarketplaceSectionProps {
  products: Product[];
  services: ServiceListing[];
  reviews: Review[];
  searchQuery: string;
  userCoords: { lat: number; lng: number } | null;
  loading?: boolean;
  onAddProductToCart: (product: Product, quantity: number) => void;
  onBuyNowProduct: (product: Product, quantity: number) => void;
  onBookService: (
    service: ServiceListing,
    bookingDate: string,
    bookingTime: string,
    petNotes: string
  ) => void;
}

const PRODUCT_CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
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

export const MarketplaceSection: React.FC<MarketplaceSectionProps> = ({
  products,
  services,
  reviews,
  searchQuery,
  userCoords,
  loading = false,
  onAddProductToCart,
  onBuyNowProduct,
  onBookService,
}) => {
  const [activeTab, setActiveTab] = useState<'products' | 'services'>('products');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [priceRange, setPriceRange] = useState<'all' | 'under500' | '500to1000' | 'over1000'>('all');
  const [selectedSeller, setSelectedSeller] = useState<string>('All');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'nearest' | 'rating' | 'priceAsc' | 'priceDesc'>('nearest');

  // Product Detail Modal
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState<number>(1);

  // Service Booking Modal
  const [bookingService, setBookingService] = useState<ServiceListing | null>(null);
  const [bookingDate, setBookingDate] = useState<string>('2026-11-29');
  const [bookingTime, setBookingTime] = useState<string>('10:00 AM');
  const [petNotes, setPetNotes] = useState<string>('');

  const refPoint = userCoords || CITY_COORDINATES.Manila;

  const sellersList = useMemo(() => {
    const names = Array.from(new Set(products.map((p) => p.sellerName)));
    return ['All', ...names];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
        if (selectedSeller !== 'All' && p.sellerName !== selectedSeller) return false;
        if (p.rating < minRating) return false;
        if (priceRange === 'under500' && p.price >= 500) return false;
        if (priceRange === '500to1000' && (p.price < 500 || p.price > 1000)) return false;
        if (priceRange === 'over1000' && p.price <= 1000) return false;
        if (
          searchQuery.trim() &&
          !`${p.name} ${p.category} ${p.sellerName} ${p.city}`
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .map((p) => ({
        ...p,
        distanceKm: calculateDistanceKm(refPoint.lat, refPoint.lng, p.lat, p.lng),
      }))
      .sort((a, b) => {
        if (sortBy === 'priceAsc') return a.price - b.price;
        if (sortBy === 'priceDesc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return a.distanceKm - b.distanceKm;
      });
  }, [
    products,
    selectedCategory,
    selectedSeller,
    minRating,
    priceRange,
    searchQuery,
    sortBy,
    refPoint,
  ]);

  const productReviews = useMemo(() => {
    if (!detailProduct) return [];
    return reviews.filter((r) => r.targetId === detailProduct.id);
  }, [detailProduct, reviews]);

  return (
    <section id="marketplace" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Header + Mode Switcher */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Pet Marketplace & Bookings
            </h2>
            <p className="mt-1 text-sm text-slate-800/85 dark:text-purple-100/85">
              Shop curated supplies from local Philippine sellers or book vet & grooming slots.
            </p>
          </div>

          <div
            data-pet-sound="arf"
            className="inline-flex rounded-full border border-purple-300/80 bg-[#FDF7FF]/95 p-1 dark:border-purple-800/60 dark:bg-[#221138]"
          >
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'products'
                  ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Shop Products ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'services'
                  ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Book Services ({services.length})
            </button>
          </div>
        </div>

        {activeTab === 'products' ? (
          <>
            {/* Category Filter Strip */}
            <div
              data-pet-sound="arf"
              className="mt-6 flex flex-wrap items-center gap-2"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white shadow-sm'
                      : 'border border-purple-200/70 bg-white text-slate-700 hover:border-pink-400 dark:border-purple-900/50 dark:bg-[#1B152A] dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Secondary Filters & Sort Bar */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-purple-300/80 bg-[#FDF7FF]/95 p-3 sm:grid-cols-4 dark:border-purple-800/60 dark:bg-[#221138]">
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value as any)}
                aria-label="Filter by price range"
                className="h-10 rounded-xl border border-purple-100 bg-purple-50/50 px-3 text-xs font-medium text-slate-800 focus:border-pink-500 focus:outline-none dark:border-purple-800/60 dark:bg-[#241C38] dark:text-slate-100"
              >
                <option value="all">All Prices (₱)</option>
                <option value="under500">Under ₱500</option>
                <option value="500to1000">₱500 – ₱1,000</option>
                <option value="over1000">Over ₱1,000</option>
              </select>

              <select
                value={selectedSeller}
                onChange={(e) => setSelectedSeller(e.target.value)}
                aria-label="Filter by seller"
                className="h-10 rounded-xl border border-purple-100 bg-purple-50/50 px-3 text-xs font-medium text-slate-800 focus:border-pink-500 focus:outline-none dark:border-purple-800/60 dark:bg-[#241C38] dark:text-slate-100"
              >
                {sellersList.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Verified Sellers' : s}
                  </option>
                ))}
              </select>

              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                aria-label="Filter by minimum rating"
                className="h-10 rounded-xl border border-purple-100 bg-purple-50/50 px-3 text-xs font-medium text-slate-800 focus:border-pink-500 focus:outline-none dark:border-purple-800/60 dark:bg-[#241C38] dark:text-slate-100"
              >
                <option value={0}>Any Rating</option>
                <option value={4.5}>4.5★ & up</option>
                <option value={4.8}>4.8★ & up</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort products"
                className="h-10 rounded-xl border border-purple-100 bg-purple-50/50 px-3 text-xs font-medium text-slate-800 focus:border-pink-500 focus:outline-none dark:border-purple-800/60 dark:bg-[#241C38] dark:text-slate-100"
              >
                <option value="nearest">Sort: Nearest Seller</option>
                <option value="rating">Sort: Top Rated</option>
                <option value="priceAsc">Price: Low to High</option>
                <option value="priceDesc">Price: High to Low</option>
              </select>
            </div>

            {/* Product Grid */}
            {loading ? (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-80 animate-pulse rounded-3xl bg-white/80 dark:bg-[#1B152A]"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-purple-200/70 bg-white p-10 text-center dark:border-purple-900/50 dark:bg-[#1B152A]">
                <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                  No products matched your filters
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Clear filters to browse all Philippine pet essentials.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setPriceRange('all');
                    setSelectedSeller('All');
                    setMinRating(0);
                  }}
                  className="mt-4 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2 text-xs font-semibold text-white"
                >
                  Show All Products
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-purple-800/60 dark:bg-[#221138]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDetailProduct(product);
                        setDetailQty(1);
                      }}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-purple-50 dark:bg-[#251C3A] text-left"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{product.distanceKm} km</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setDetailProduct(product);
                          setDetailQty(1);
                        }}
                        className="mt-1.5 text-left font-display text-base font-bold text-slate-900 hover:text-pink-600 transition-colors dark:text-white dark:hover:text-pink-400"
                      >
                        {product.name}
                      </button>

                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Sold by {product.sellerName}
                      </p>

                      <div className="mt-2.5 flex items-center gap-3 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          <span className="font-mono-tabular">
                            {product.rating.toFixed(1)}
                          </span>
                          <span className="text-slate-400">
                            ({product.reviewCount})
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={
                            product.stock > 5
                              ? 'font-medium text-emerald-600 dark:text-emerald-400'
                              : product.stock > 0
                                ? 'font-medium text-amber-600 dark:text-amber-400'
                                : 'font-medium text-rose-600 dark:text-rose-400'
                          }
                        >
                          {product.stock > 0
                            ? `In stock (${product.stock})`
                            : 'Out of stock'}
                        </span>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                        <span className="font-display text-lg font-extrabold text-slate-900 font-mono-tabular dark:text-white">
                          {formatPHP(product.price)}
                        </span>
                        <button
                          type="button"
                          disabled={product.stock === 0}
                          onClick={() => onAddProductToCart(product, 1)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-40 whitespace-nowrap"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          <span>Add to cart</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          /* Service Booking Grid */
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {services.map((service) => (
              <article
                key={service.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-purple-200/70 bg-white shadow-sm sm:flex-row dark:border-purple-900/50 dark:bg-[#1B152A]"
              >
                <div className="aspect-[4/3] w-full shrink-0 overflow-hidden bg-purple-50 sm:w-48 dark:bg-[#251C3A]">
                  <img
                    src={service.image}
                    alt={service.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-300">
                    <span>{service.serviceType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{service.durationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{service.city}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                    {service.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {service.sellerName} · ★ {service.rating.toFixed(1)}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {service.description}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <div>
                      <span className="text-[11px] text-slate-400 block">
                        Upfront booking price
                      </span>
                      <span className="font-display text-lg font-extrabold text-slate-900 font-mono-tabular dark:text-white">
                        {formatPHP(service.price)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingService(service)}
                      className="rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
                    >
                      Book slot
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      {detailProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl sm:p-8 dark:border-purple-900 dark:bg-[#1B152A]">
            <button
              type="button"
              onClick={() => setDetailProduct(null)}
              aria-label="Close product detail"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-purple-200 text-slate-500 hover:text-slate-900 dark:border-purple-800 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-purple-50 dark:bg-[#251C3A]">
                <img
                  src={detailProduct.image}
                  alt={detailProduct.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col">
                <p className="text-xs font-medium text-purple-600 dark:text-purple-300">
                  {detailProduct.category} · {detailProduct.sellerName} ({detailProduct.city})
                </p>
                <h3
                  id="pdp-title"
                  className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
                >
                  {detailProduct.name}
                </h3>

                <div className="mt-2 flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <span className="font-mono-tabular">{detailProduct.rating.toFixed(1)}</span>
                    <span className="text-slate-400">
                      ({detailProduct.reviewCount} reviews)
                    </span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    {detailProduct.stock} available
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {detailProduct.description}
                </p>

                <div className="mt-5 flex items-center justify-between border-y border-purple-100 py-3 dark:border-purple-900/50">
                  <span className="font-display text-2xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
                    {formatPHP(detailProduct.price)}
                  </span>

                  <div className="inline-flex items-center gap-2 rounded-full border border-purple-200 px-2 py-1 dark:border-purple-800">
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-purple-100 dark:hover:bg-purple-900"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold font-mono-tabular">
                      {detailQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailQty((q) => Math.min(detailProduct.stock, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-purple-100 dark:hover:bg-purple-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={detailProduct.stock === 0}
                    onClick={() => {
                      onAddProductToCart(detailProduct, detailQty);
                      setDetailProduct(null);
                    }}
                    className="rounded-full border border-purple-300 bg-white px-4 py-3 text-sm font-semibold text-purple-700 hover:border-pink-400 dark:border-purple-700 dark:bg-[#241C38] dark:text-purple-200"
                  >
                    Add to cart
                  </button>
                  <button
                    type="button"
                    disabled={detailProduct.stock === 0}
                    onClick={() => {
                      onBuyNowProduct(detailProduct, detailQty);
                      setDetailProduct(null);
                    }}
                    className="rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95"
                  >
                    Buy now
                  </button>
                </div>
              </div>
            </div>

            {/* Verified Customer Reviews */}
            <div className="mt-7 border-t border-purple-100 pt-5 dark:border-purple-900/50">
              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Verified Customer Reviews
              </h4>
              {productReviews.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No written reviews yet. Complete an order to leave the first review!
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {productReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl bg-purple-50/70 p-3.5 dark:bg-[#241C38]"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {rev.customerName} · Verified Buyer
                        </span>
                        <span className="text-amber-600 dark:text-amber-400 font-mono-tabular">
                          ★ {rev.rating}.0 · {rev.createdAt}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Service Booking Modal */}
      {bookingService && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onBookService(bookingService, bookingDate, bookingTime, petNotes);
              setBookingService(null);
              setPetNotes('');
            }}
            className="relative w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setBookingService(null)}
              aria-label="Close booking dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-xs font-medium text-purple-600 dark:text-purple-300">
              {bookingService.serviceType} · {bookingService.sellerName}
            </p>
            <h3
              id="booking-title"
              className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {bookingService.name}
            </h3>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Calendar className="h-3.5 w-3.5 text-pink-500" />
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-pink-500" />
                  Preferred Time Slot
                </label>
                <select
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="h-11 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                >
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="01:30 PM">01:30 PM</option>
                  <option value="03:30 PM">03:30 PM</option>
                  <option value="05:00 PM">05:00 PM</option>
                </select>
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <PawPrint className="h-3.5 w-3.5 text-pink-500" />
                  Pet Name, Breed & Notes
                </label>
                <input
                  type="text"
                  required
                  value={petNotes}
                  onChange={(e) => setPetNotes(e.target.value)}
                  placeholder="e.g. Tala (Puspin, 3kg) — gentle trim"
                  className="h-11 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-purple-100 pt-4 dark:border-purple-900/50">
              <div>
                <span className="text-xs text-slate-500 block">Total price</span>
                <span className="font-display text-xl font-extrabold text-slate-900 font-mono-tabular dark:text-white">
                  {formatPHP(bookingService.price)}
                </span>
              </div>
              <button
                type="submit"
                className="rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95"
              >
                Add Booking to Cart
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
