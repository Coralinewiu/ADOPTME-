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
  Review,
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
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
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
  onAdvanceOrderStatus,
  onSubmitOrderReview,
}) => {
  const [reviewingOrder, setReviewingOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const visibleOrders = orders.filter(
    (o) => !user || user.role !== 'customer' || o.customerId === user.id || o.customerId === 'cust-demo'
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
        Track deliveries and service bookings across Manila, Quezon City, Cebu & Davao.
      </p>

      {visibleOrders.length === 0 ? (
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
            const nextStatus =
              currentIdx < ORDER_STEPS.length - 1
                ? ORDER_STEPS[currentIdx + 1]
                : null;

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
                    {nextStatus && (
                      <button
                        type="button"
                        onClick={() => onAdvanceOrderStatus(order.id, nextStatus)}
                        className="rounded-full border border-purple-200 px-3.5 py-1.5 text-xs font-semibold text-purple-700 hover:border-pink-400 dark:border-purple-800 dark:text-purple-300"
                      >
                        Simulate: Mark {nextStatus}
                      </button>
                    )}
                    {order.status === 'Delivered' && !order.hasReviewed && (
                      <button
                        type="button"
                        onClick={() => setReviewingOrder(order)}
                        className="rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        Leave Verified Review
                      </button>
                    )}
                    {order.hasReviewed && (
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
              Rate Your Completed Order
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
              placeholder="How was the product quality or delivery?"
              className="mt-4 w-full rounded-xl border border-purple-200 bg-purple-50/40 p-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="mt-4 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white"
            >
              {submitting ? 'Submitting...' : 'Post Verified Review'}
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
      desc: 'Pinpoint 24-hour vets, pet hotels, and local shops across Metro Manila, Cebu, and Davao—or filter curated food and accessories.',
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
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Three simple steps from discovery to doorstep delivery or adoption day.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map(({ num, title, desc, icon: Icon }) => (
            <div
              key={num}
              className="rounded-3xl border border-purple-200/70 bg-white p-6 shadow-sm dark:border-purple-900/50 dark:bg-[#1B152A]"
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

export const CommunityReviewsSection: React.FC<{ reviews: Review[] }> = ({
  reviews,
}) => {
  return (
    <section className="py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
          Verified Pet Parent Reviews
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {reviews.slice(0, 6).map((rev) => (
            <div
              key={rev.id}
              className="rounded-3xl border border-purple-200/70 bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B152A]"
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
                {rev.customerName} · Verified Order · {rev.createdAt}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
