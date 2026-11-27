import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Store,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type {
  CartItem,
  FulfillmentType,
  Order,
  PaymentMethod,
  PhilippineCity,
  User,
} from '../types';
import { processPrototypePayment } from '../services/paymentGateway';
import { formatPHP } from '../utils/format';
import { MascotEmptyState } from './Mascot';

interface CartCheckoutDrawerProps {
  open: boolean;
  cart: CartItem[];
  user: User | null;
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
  onBrowseProducts: () => void;
  onTrackOrder: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  cart,
  user,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onBrowseProducts,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>('delivery');
  const [customerName, setCustomerName] = useState(user?.name || 'Sofia Reyes');
  const [customerPhone, setCustomerPhone] = useState('+63 917 880 1122');
  const [shippingAddress, setShippingAddress] = useState(
    '45 Esteban Abada St, Loyola Heights'
  );
  const [city, setCity] = useState<PhilippineCity>(user?.city || 'Quezon City');
  const [postalCode, setPostalCode] = useState('1108');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GCash');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const hasProduct = useMemo(
    () => cart.some((item) => item.kind === 'product'),
    [cart]
  );

  const shippingFee = useMemo(() => {
    if (!hasProduct || fulfillmentType === 'pickup' || subtotal >= 1500 || subtotal === 0) {
      return 0;
    }
    return 85;
  }, [hasProduct, fulfillmentType, subtotal]);

  const total = subtotal + shippingFee;

  if (!open) return null;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const paymentResult = await processPrototypePayment({
        amountPhp: total,
        method: paymentMethod,
        customerEmail: user?.email || 'guest@adoptme.ph',
      });

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: user?.id || 'cust-demo',
          customerName,
          customerPhone,
          fulfillmentType,
          shippingAddress:
            fulfillmentType === 'pickup'
              ? `Store / Clinic Pickup (${city})`
              : shippingAddress,
          city,
          postalCode,
          paymentMethod,
          paymentReference: paymentResult.reference,
          paymentGateway: paymentResult.gateway,
          items: cart,
        }),
      });

      if (!res.ok) {
        throw new Error('Could not complete checkout. Please check your items.');
      }

      const data = await res.json();
      setConfirmedOrder(data.order);
      onOrderCreated(data.order);
      onClearCart();
      setStep('confirmed');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-[#161024]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-100 px-6 py-4 dark:border-purple-900/50">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {step === 'cart'
                ? 'Your Cart'
                : step === 'checkout'
                  ? 'Checkout'
                  : 'Order Confirmed'}
            </h2>
            {step !== 'confirmed' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Free delivery over ₱1,500 · Metro Manila, Cebu & Davao
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (step === 'confirmed') setStep('cart');
              onClose();
            }}
            aria-label="Close drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-purple-200 text-slate-500 hover:text-slate-900 dark:border-purple-800 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-5">
              <div className="flex flex-col items-center rounded-3xl bg-emerald-50/80 p-6 text-center dark:bg-emerald-950/30">
                <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                <h3 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white">
                  Salamat, {confirmedOrder.customerName.split(' ')[0]}!
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Order{' '}
                  <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                    {confirmedOrder.orderNumber}
                  </span>{' '}
                  is placed and sent to the seller.
                </p>
              </div>

              <div className="rounded-2xl border border-purple-100 p-4 text-xs space-y-2 dark:border-purple-900/50">
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Method</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {confirmedOrder.paymentMethod} ({confirmedOrder.paymentGateway})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference</span>
                  <span className="font-mono-tabular text-slate-700 dark:text-slate-200">
                    {confirmedOrder.paymentReference}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fulfillment</span>
                  <span className="capitalize font-semibold text-slate-900 dark:text-white">
                    {confirmedOrder.fulfillmentType} · {confirmedOrder.city}
                  </span>
                </div>
                <div className="flex justify-between border-t border-purple-100 pt-2 text-sm font-bold dark:border-purple-900/50">
                  <span>Total Paid</span>
                  <span className="font-mono-tabular">
                    {formatPHP(confirmedOrder.totalPaid)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('cart');
                  onClose();
                  onTrackOrder();
                }}
                className="w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95"
              >
                Track My Order
              </button>
            </div>
          ) : cart.length === 0 ? (
            <MascotEmptyState
              title="Your cart is empty!"
              message="Your cart is empty, let's fill it! Pick treats, cat food, or book a vet visit."
              actionLabel="Browse Marketplace"
              onAction={() => {
                onClose();
                onBrowseProducts();
              }}
            />
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3.5 rounded-2xl border border-purple-100 p-3 dark:border-purple-900/50 dark:bg-[#1E1730]"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-20 w-20 shrink-0 rounded-xl object-cover bg-purple-50"
                  />
                  <div className="flex flex-1 flex-col min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-purple-600 dark:text-purple-300 truncate">
                          {item.categoryLabel} · {item.sellerName}
                        </p>
                        <h4 className="font-display text-sm font-bold text-slate-900 truncate dark:text-white">
                          {item.name}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.kind === 'service' && item.bookingDate && (
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-300">
                        Slot: {item.bookingDate} at {item.bookingTime}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                        {formatPHP(item.unitPrice * item.quantity)}
                      </span>
                      {item.kind === 'product' && (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 px-1.5 py-0.5 dark:border-purple-800">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            aria-label="Decrease quantity"
                            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-purple-100 dark:hover:bg-purple-900"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold font-mono-tabular">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            aria-label="Increase quantity"
                            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-purple-100 dark:hover:bg-purple-900"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Checkout Form */
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Fulfillment Option
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('delivery')}
                    className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold transition-colors ${
                      fulfillmentType === 'delivery'
                        ? 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300'
                        : 'border-purple-200 text-slate-600 dark:border-purple-800 dark:text-slate-300'
                    }`}
                  >
                    <Truck className="h-4 w-4" />
                    <span>Delivery</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('pickup')}
                    className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold transition-colors ${
                      fulfillmentType === 'pickup'
                        ? 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300'
                        : 'border-purple-200 text-slate-600 dark:border-purple-800 dark:text-slate-300'
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    <span>Store / Clinic Pickup</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Recipient Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                  />
                </div>
              </div>

              {fulfillmentType === 'delivery' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Street / Unit / Barangay
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        City
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value as PhilippineCity)}
                        className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                      >
                        <option value="Manila">Manila</option>
                        <option value="Quezon City">Quezon City</option>
                        <option value="Makati">Makati</option>
                        <option value="Cebu">Cebu</option>
                        <option value="Davao">Davao</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="h-10 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Payment Method (Prototype — PayMongo / Xendit / COD adapter) */}
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Payment Method (Prototype)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'GCash', label: 'GCash', icon: Smartphone },
                      { id: 'Maya', label: 'Maya', icon: Wallet },
                      { id: 'Card', label: 'Credit / Debit', icon: CreditCard },
                      { id: 'COD', label: 'Cash on Delivery', icon: Truck },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id)}
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        paymentMethod === id
                          ? 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300'
                          : 'border-purple-200 text-slate-700 dark:border-purple-800 dark:text-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span>
                    Simulated PayMongo/Xendit prototype. No real payment or card data is
                    stored.
                  </span>
                </p>
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & CTA */}
        {cart.length > 0 && step !== 'confirmed' && (
          <div className="border-t border-purple-100 bg-purple-50/40 p-6 dark:border-purple-900/50 dark:bg-[#1B152A]">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono-tabular font-semibold">
                  {formatPHP(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Shipping ({fulfillmentType === 'pickup' ? 'Pickup' : 'Standard PH'})</span>
                <span className="font-mono-tabular font-semibold">
                  {shippingFee === 0 ? 'Free' : formatPHP(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-purple-200/70 pt-2 text-base font-bold text-slate-900 dark:border-purple-800 dark:text-white">
                <span>Total</span>
                <span className="font-mono-tabular">{formatPHP(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="mt-4 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="mt-4 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="rounded-full border border-purple-200 px-5 py-3 text-xs font-semibold text-slate-700 dark:border-purple-800 dark:text-slate-200"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Processing...' : `Place Order · ${formatPHP(total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
