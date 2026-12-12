import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type {
  AdoptablePet,
  Order,
  OrderStatus,
  Place,
  Product,
  Review,
  ServiceListing,
  User,
} from '../types';
import { formatPHP } from '../utils/format';
import { MascotEmptyState } from './Mascot';

const ORDER_STEPS: OrderStatus[] = [
  'Placed',
  'Preparing',
  'Out for delivery',
  'Delivered',
];

interface OrdersViewProps {
  orders: Order[];
  user: User | null;
  onBackHome: () => void;
  onOpenAuth: () => void;
  onSubmitOrderReview: (payload: {
    targetId: string;
    targetName: string;
    targetType: 'product' | 'service' | 'place';
    orderId: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
}

export const CustomerOrdersView: React.FC<OrdersViewProps> = ({
  orders,
  user,
  onBackHome,
  onOpenAuth,
  onSubmitOrderReview,
}) => {
  const [reviewingOrder, setReviewingOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const visibleOrders = !user
    ? []
    : orders.filter(
        (o) => user.role !== 'customer' || o.customerId === user.id
      );

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingOrder || reviewingOrder.items.length === 0) return;
    setSubmitting(true);
    try {
      const firstItem = reviewingOrder.items[0];
      await onSubmitOrderReview({
        targetId: firstItem.itemId,
        targetName: firstItem.name,
        targetType: firstItem.kind,
        orderId: reviewingOrder.id,
        rating,
        comment,
      });
      setReviewingOrder(null);
      setComment('');
      setRating(5);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-pink-600 dark:text-purple-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Storefront</span>
      </button>

      <h1 className="mt-3 font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
        My Orders & Live Tracking
      </h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Track deliveries and service bookings anywhere across the Philippines.
      </p>

      {!user ? (
        <div className="mt-8">
          <MascotEmptyState
            title="Sign in to view your orders"
            message="Please sign in to place orders and track your deliveries or service bookings."
            actionLabel="Sign in"
            onAction={onOpenAuth}
          />
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="mt-8">
          <MascotEmptyState
            title="No orders yet"
            message="Looks like you haven't placed an order yet. Let's find treats or vet bookings!"
            actionLabel="Explore Marketplace"
            onAction={onBackHome}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {visibleOrders.map((order) => {
            const currentIdx = ORDER_STEPS.indexOf(order.status);

            return (
              <div
                key={order.id}
                className="rounded-3xl border border-purple-200/70 bg-white p-6 shadow-sm dark:border-purple-900/50 dark:bg-[#1B152A]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-100 pb-4 dark:border-purple-900/50">
                  <div>
                    <p className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(order.createdAt).toLocaleDateString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}{' '}
                      · {order.paymentMethod} ·{' '}
                      <span className="capitalize">{order.fulfillmentType}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-display text-lg font-extrabold text-slate-900 font-mono-tabular dark:text-white">
                      {formatPHP(order.totalPaid)}
                    </span>
                    <p className="text-xs font-semibold text-pink-600 dark:text-pink-400">
                      {order.status}
                    </p>
                  </div>
                </div>

                {/* 4-Step Progress Tracker */}
                <div className="mt-5 grid grid-cols-4 gap-2">
                  {ORDER_STEPS.map((stepName, idx) => {
                    const done = idx <= currentIdx;
                    return (
                      <div key={stepName} className="flex flex-col items-center text-center">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                            done
                              ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                              : 'bg-purple-100 text-slate-400 dark:bg-purple-950/60'
                          }`}
                        >
                          {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                        </div>
                        <span
                          className={`mt-1.5 text-[11px] font-medium ${
                            done
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-400'
                          }`}
                        >
                          {stepName}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Items */}
                <div className="mt-5 space-y-2 border-t border-purple-100 pt-4 dark:border-purple-900/50">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200">
                        {item.quantity}× {item.name}{' '}
                        {item.bookingDate ? `(${item.bookingDate} ${item.bookingTime})` : ''}
                      </span>
                      <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                        {formatPHP(item.itemTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {order.shippingAddress}, {order.city}
                  </span>
                  <div className="flex items-center gap-2">
                    {!order.hasReviewed ? (
                      <button
                        type="button"
                        onClick={() => setReviewingOrder(order)}
                        className="rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
                      >
                        {order.status === 'Delivered' ? 'Leave Verified Review' : 'Leave a Review'}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Reviewed ✓
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleReviewSubmit}
            className="relative w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setReviewingOrder(null)}
              aria-label="Close review modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {reviewingOrder.status === 'Delivered' ? 'Rate Your Completed Order' : 'Review Your Order'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {reviewingOrder.items[0]?.name}
            </p>
            <div className="mt-4 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`p-1 ${
                    star <= rating ? 'text-amber-400' : 'text-slate-300'
                  }`}
                >
                  <Star className="h-6 w-6 fill-current" />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the product quality or service?"
              className="mt-4 w-full rounded-xl border border-purple-200 bg-purple-50/40 p-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="mt-4 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white"
            >
              {submitting
                ? 'Submitting...'
                : reviewingOrder.status === 'Delivered'
                  ? 'Post Verified Review'
                  : 'Post Review'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

interface SavedViewProps {
  savedPlaces: Place[];
  favoritePets: AdoptablePet[];
  onBackHome: () => void;
  onRemovePlace: (id: string) => void;
  onRemovePet: (id: string) => void;
}

export const SavedFavoritesView: React.FC<SavedViewProps> = ({
  savedPlaces,
  favoritePets,
  onBackHome,
  onRemovePlace,
  onRemovePet,
}) => {
  const isEmpty = savedPlaces.length === 0 && favoritePets.length === 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-pink-600 dark:text-purple-300"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Storefront</span>
      </button>

      <h1 className="mt-3 font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
        Saved Places & Favorite Pets
      </h1>

      {isEmpty ? (
        <div className="mt-8">
          <MascotEmptyState
            title="No saved places or pets yet!"
            message="Tap the heart icon on any clinic, pet shop, or adoptable pet to save them here."
            actionLabel="Discover Nearby Care"
            onAction={onBackHome}
          />
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {savedPlaces.length > 0 && (
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Saved Clinics & Shops ({savedPlaces.length})
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {savedPlaces.map((place) => (
                  <div
                    key={place.id}
                    className="flex items-start justify-between rounded-3xl border border-purple-200/70 bg-white p-4 dark:border-purple-900/50 dark:bg-[#1B152A]"
                  >
                    <div>
                      <p className="text-xs font-medium text-purple-600 dark:text-purple-300">
                        {place.category} · {place.city}
                      </p>
                      <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                        {place.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {place.address}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemovePlace(place.id)}
                      aria-label={`Unsave ${place.name}`}
                      className="text-pink-500 hover:text-pink-700"
                    >
                      <Heart className="h-5 w-5 fill-current" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {favoritePets.length > 0 && (
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Favorite Adoptable Pets ({favoritePets.length})
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {favoritePets.map((pet) => (
                  <div
                    key={pet.id}
                    className="overflow-hidden rounded-3xl border border-purple-200/70 bg-white dark:border-purple-900/50 dark:bg-[#1B152A]"
                  >
                    <img
                      src={pet.image}
                      alt={pet.name}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="flex items-center justify-between p-4">
                      <div>
                        <h3 className="font-display font-bold text-slate-900 dark:text-white">
                          {pet.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {pet.breed} · {pet.city}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemovePet(pet.id)}
                        aria-label={`Unfavorite ${pet.name}`}
                        className="text-pink-500"
                      >
                        <Heart className="h-5 w-5 fill-current" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Locate or Browse',
      desc: 'Pinpoint 24-hour vets, pet hotels, and local shops anywhere in the Philippines—or filter curated food and accessories.',
      icon: Search,
    },
    {
      num: '02',
      title: 'Buy, Book, or Adopt',
      desc: 'Add essentials to your cart, lock in grooming or vet slots with upfront PHP prices, or apply to adopt an Aspin or Puspin at 0% fee.',
      icon: ShoppingBag,
    },
    {
      num: '03',
      title: 'Track & Review',
      desc: 'Pay smoothly via GCash, Maya, card, or COD, track live delivery progress, and share verified reviews with fellow pet parents.',
      icon: Truck,
    },
  ];

  return (
    <section className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            How Adopt Me Works
          </h2>
          <p className="mt-1 text-sm text-slate-800/85 dark:text-purple-100/85">
            Three simple steps from discovery to doorstep delivery or adoption day.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map(({ num, title, desc, icon: Icon }) => (
            <div
              key={num}
              className="rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 p-6 shadow-sm dark:border-purple-800/60 dark:bg-[#221138]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono-tabular text-sm font-bold text-purple-400">
                  {num}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

interface CommunityReviewsSectionProps {
  reviews: Review[];
  products: Product[];
  services: ServiceListing[];
  places: Place[];
  user: User | null;
  onOpenAuth: () => void;
  onSubmitReview: (payload: {
    targetId: string;
    targetName: string;
    targetType: 'product' | 'service' | 'place';
    rating: number;
    comment: string;
    customerName?: string;
  }) => Promise<void>;
}

export const CommunityReviewsSection: React.FC<CommunityReviewsSectionProps> = ({
  reviews,
  products,
  services,
  places,
  user,
  onOpenAuth,
  onSubmitReview,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [targetType, setTargetType] = useState<'product' | 'service' | 'place'>(
    'product'
  );
  const [targetId, setTargetId] = useState<string>('');
  const [customerNameInput, setCustomerNameInput] = useState<string>(
    user?.name || ''
  );
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const targetOptions =
    targetType === 'product'
      ? products.map((p) => ({ id: p.id, name: p.name }))
      : targetType === 'service'
        ? services.map((s) => ({ id: s.id, name: s.name }))
        : places.map((pl) => ({ id: pl.id, name: `${pl.name} (${pl.city})` }));

  const openModal = () => {
    const firstOption = products[0]?.id || services[0]?.id || places[0]?.id || '';
    if (products.length > 0) {
      setTargetType('product');
      setTargetId(products[0].id);
    } else if (services.length > 0) {
      setTargetType('service');
      setTargetId(services[0].id);
    } else {
      setTargetType('place');
      setTargetId(firstOption);
    }
    setCustomerNameInput(user?.name || '');
    setRating(5);
    setComment('');
    setShowModal(true);
  };

  const handleTargetTypeChange = (nextType: 'product' | 'service' | 'place') => {
    setTargetType(nextType);
    if (nextType === 'product') {
      setTargetId(products[0]?.id || '');
    } else if (nextType === 'service') {
      setTargetId(services[0]?.id || '');
    } else {
      setTargetId(places[0]?.id || '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const picked = targetOptions.find((o) => o.id === targetId) || targetOptions[0];
    if (!picked || !comment.trim()) return;
    setSubmitting(true);
    try {
      await onSubmitReview({
        targetId: picked.id,
        targetName: picked.name,
        targetType,
        rating,
        comment: comment.trim(),
        customerName: user?.name || customerNameInput.trim() || 'Pet Parent',
      });
      setShowModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
            Verified Pet Parent Reviews
          </h2>

          <button
            type="button"
            onClick={openModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap"
          >
            <Star className="h-3.5 w-3.5 fill-current" />
            <span>Write a Review</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {reviews.slice(0, 6).map((rev) => (
            <div
              key={rev.id}
              className="rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 p-5 dark:border-purple-800/60 dark:bg-[#221138]"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-purple-600 dark:text-purple-300 truncate max-w-[200px]">
                  {rev.targetName}
                </span>
                <span className="font-mono-tabular font-semibold text-amber-500">
                  ★ {rev.rating}.0
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                “{rev.comment}”
              </p>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {rev.customerName} · {rev.verifiedPurchase ? 'Verified Customer' : 'Customer Review'} · {rev.createdAt}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Review Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSubmit}
            className="relative w-full max-w-md rounded-3xl border border-purple-200 bg-gradient-to-br from-[#FBF7FF] via-white to-[#FFF3F9] p-6 shadow-2xl dark:border-purple-900 dark:from-[#1B152A] dark:via-[#221636] dark:to-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setShowModal(false)}
              aria-label="Close customer review modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 hover:text-pink-600 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="text-xs font-semibold text-purple-600 dark:text-purple-300">
              Customer Feedback
            </p>
            <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Share Your Review
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Rate a product, grooming/vet booking, or clinic you visited.
            </p>

            <div className="mt-4 space-y-3">
              {!user ? (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Your Name
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowModal(false);
                        onOpenAuth();
                      }}
                      className="text-[11px] font-semibold text-pink-600 hover:underline dark:text-pink-400"
                    >
                      Or sign in
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={customerNameInput}
                    onChange={(e) => setCustomerNameInput(e.target.value)}
                    placeholder="e.g., Maria Santos"
                    className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
              ) : (
                <p className="text-xs font-medium text-purple-700 dark:text-purple-300">
                  Posting as <span className="font-bold">{user.name}</span>
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  What are you reviewing?
                </label>
                <div data-pet-sound="arf" className="mt-1.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'product', label: 'Product' },
                      { key: 'service', label: 'Service' },
                      { key: 'place', label: 'Clinic / Place' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleTargetTypeChange(opt.key)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                        targetType === opt.key
                          ? 'border-pink-500 bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white'
                          : 'border-purple-200 bg-white text-slate-700 hover:border-pink-300 dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Select {targetType === 'product' ? 'Product' : targetType === 'service' ? 'Service' : 'Clinic / Location'}
                </label>
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                >
                  {targetOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Rating
                </label>
                <div className="mt-1 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className={`p-0.5 transition-transform hover:scale-110 ${
                        star <= rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'
                      }`}
                    >
                      <Star className="h-6 w-6 fill-current" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Your Review
                </label>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how your pet liked it or how the service went..."
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-white p-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? 'Publishing Review...' : 'Post Review'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
