import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  MapPin,
  Minus,
  Plus,
  Receipt,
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
import { formatPHP, PHILIPPINE_CITIES } from '../utils/format';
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
  onOpenAuth: () => void;
}

interface ConfettiPiece {
  id: number;
  leftPct: number;
  delay: number;
  duration: number;
  width: number;
  height: number;
  driftX: number;
  rotateFrom: number;
  rotateTo: number;
  color: string;
  shape: 'rect' | 'circle' | 'pill';
}

const PINK_CONFETTI_COLORS = [
  '#ec4899',
  '#f472b6',
  '#db2777',
  '#f9a8d4',
  '#e879f9',
  '#c084fc',
  '#fda4af',
];

interface SavedAddress {
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  city: PhilippineCity;
  postalCode: string;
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
  onOpenAuth,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>('delivery');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState('+63 917 880 1122');
  const [shippingAddress, setShippingAddress] = useState(
    '45 Esteban Abada St, Loyola Heights'
  );
  const [city, setCity] = useState<PhilippineCity>(user?.city || 'Manila');
  const [postalCode, setPostalCode] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GCash');
  const [savedAddress, setSavedAddress] = useState<SavedAddress | null>(null);
  const [addressSavedNotice, setAddressSavedNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confettiPieces, setConfettiPieces] = useState<ConfettiPiece[]>([]);
  const confettiTimerRef = useRef<number | null>(null);

  const storageSuffix = user?.id || 'guest';
  const addressStorageKey = `adoptme_saved_address_${storageSuffix}`;

  useEffect(() => {
    return () => {
      if (confettiTimerRef.current !== null) {
        window.clearTimeout(confettiTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    try {
      const rawAddress = localStorage.getItem(addressStorageKey);
      if (rawAddress) {
        const parsed = JSON.parse(rawAddress) as SavedAddress;
        setSavedAddress(parsed);
        setCustomerName(parsed.customerName || user?.name || '');
        setCustomerPhone(parsed.customerPhone || '+63 917 880 1122');
        setShippingAddress(parsed.shippingAddress || '');
        setCity(parsed.city || user?.city || 'Manila');
        setPostalCode(parsed.postalCode || '1000');
      } else {
        setSavedAddress(null);
        if (user) {
          setCustomerName(user.name);
          if (user.city) setCity(user.city);
        }
      }
    } catch {
      setSavedAddress(null);
    }
  }, [open, addressStorageKey, user]);

  useEffect(() => {
    if (user) {
      setErrorMsg(null);
    } else if (step === 'checkout') {
      setStep('cart');
    }
  }, [user, step]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const hasProduct = useMemo(
    () => cart.some((item) => item.kind === 'product'),
    [cart]
  );

  const isServiceOnly = !hasProduct && cart.length > 0;
  const effectiveFulfillment: FulfillmentType = isServiceOnly ? 'pickup' : fulfillmentType;

  const shippingFee = useMemo(() => {
    if (!hasProduct || effectiveFulfillment === 'pickup' || subtotal >= 1500 || subtotal === 0) {
      return 0;
    }
    return 85;
  }, [hasProduct, effectiveFulfillment, subtotal]);

  const total = subtotal + shippingFee;

  const isAddressMatchesSaved = Boolean(
    savedAddress &&
      savedAddress.customerName === customerName &&
      savedAddress.customerPhone === customerPhone &&
      savedAddress.shippingAddress === shippingAddress &&
      savedAddress.city === city &&
      savedAddress.postalCode === postalCode
  );

  const handleSaveAddress = () => {
    if (!shippingAddress.trim() || !city.trim() || !postalCode.trim()) {
      setErrorMsg('Please fill in your street, city, and postal code before saving your address.');
      return;
    }
    const nextSaved: SavedAddress = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      shippingAddress: shippingAddress.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
    };
    localStorage.setItem(addressStorageKey, JSON.stringify(nextSaved));
    setSavedAddress(nextSaved);
    setErrorMsg(null);
    setAddressSavedNotice('Delivery address saved!');
    window.setTimeout(() => setAddressSavedNotice(null), 2600);
  };

  const handleClearSavedAddress = () => {
    localStorage.removeItem(addressStorageKey);
    setSavedAddress(null);
    setAddressSavedNotice(null);
  };

  const handleApplySavedAddress = () => {
    if (!savedAddress) return;
    setCustomerName(savedAddress.customerName);
    setCustomerPhone(savedAddress.customerPhone);
    setShippingAddress(savedAddress.shippingAddress);
    setCity(savedAddress.city);
    setPostalCode(savedAddress.postalCode);
  };

  if (!open) return null;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Please sign in before placing an order.');
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const paymentResult = await processPrototypePayment({
        amountPhp: total,
        method: paymentMethod,
        customerEmail: user.email,
      });

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: user.id,
          customerName,
          customerPhone,
          fulfillmentType: effectiveFulfillment,
          shippingAddress: isServiceOnly
            ? `In-Clinic / Salon Visit (${city})`
            : effectiveFulfillment === 'pickup'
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
        const errData = await res.json().catch(() => ({}));
        throw new Error(
          errData.error || 'Could not complete checkout. Please check your items.'
        );
      }

      const data = await res.json();
      setConfirmedOrder(data.order);
      onOrderCreated(data.order);
      onClearCart();
      setStep('confirmed');

      // Launch pink confetti celebration
      if (confettiTimerRef.current !== null) {
        window.clearTimeout(confettiTimerRef.current);
      }
      const shapes: ConfettiPiece['shape'][] = ['rect', 'circle', 'pill'];
      const pieces: ConfettiPiece[] = Array.from({ length: 65 }, (_, idx) => ({
        id: Date.now() + idx,
        leftPct: Math.random() * 98 + 1,
        delay: Math.random() * 0.55,
        duration: 2.2 + Math.random() * 1.5,
        width: 7 + Math.floor(Math.random() * 7),
        height: 9 + Math.floor(Math.random() * 10),
        driftX: Math.random() * 140 - 70,
        rotateFrom: Math.random() * 180,
        rotateTo: Math.random() * 720 - 360,
        color: PINK_CONFETTI_COLORS[idx % PINK_CONFETTI_COLORS.length],
        shape: shapes[idx % shapes.length],
      }));
      setConfettiPieces(pieces);
      confettiTimerRef.current = window.setTimeout(() => {
        setConfettiPieces([]);
      }, 4200);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadReceipt = (order: Order) => {
    const orderHasProduct = order.items.some((item) => item.kind === 'product');
    const lines = [
      '========================================',
      '        ADOPT ME PHILIPPINES',
      '        OFFICIAL ORDER RECEIPT',
      '========================================',
      `Order No:   ${order.orderNumber}`,
      `Date:       ${new Date(order.createdAt).toLocaleString('en-PH')}`,
      `Customer:   ${order.customerName}`,
      `Phone:      ${order.customerPhone}`,
      `${orderHasProduct ? 'Fulfill' : 'Visit'}:      ${
        orderHasProduct
          ? `${order.fulfillmentType.toUpperCase()} - ${order.shippingAddress}, ${order.city} ${order.postalCode}`
          : order.shippingAddress
      }`,
      `Payment:    ${order.paymentMethod} (${order.paymentGateway})`,
      `Reference:  ${order.paymentReference}`,
      '----------------------------------------',
      'ITEMS:',
      ...order.items.map(
        (item) =>
          `${item.quantity}x ${item.name} (${item.sellerName})${
            item.bookingDate ? ` [${item.bookingDate} ${item.bookingTime || ''}]` : ''
          } - ${formatPHP(item.itemTotal)}`
      ),
      '----------------------------------------',
      `Subtotal:   ${formatPHP(order.subtotal)}`,
      `${orderHasProduct ? 'Shipping' : 'Booking'}:   ${
        order.shippingFee === 0 ? 'Free' : formatPHP(order.shippingFee)
      }`,
      `TOTAL PAID: ${formatPHP(order.totalPaid)}`,
      '========================================',
      'Salamat for supporting local pet care!',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AdoptMe-Receipt-${order.orderNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
                {isServiceOnly
                  ? 'In-clinic / salon appointment · Pay online or upon visit'
                  : 'Free delivery over ₱1,500 · Nationwide across the Philippines'}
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
            <div className="space-y-4">
              <div className="flex flex-col items-center rounded-3xl bg-gradient-to-br from-pink-100/90 via-purple-50 to-pink-50 p-5 text-center border border-pink-200 dark:border-pink-900/50 dark:from-pink-950/40 dark:via-purple-950/40 dark:to-[#1B152A]">
                <CheckCircle2 className="h-11 w-11 text-pink-500" />
                <h3 className="mt-2.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                  Salamat, {confirmedOrder.customerName.split(' ')[0]}!
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Order{' '}
                  <span className="font-mono-tabular font-bold text-purple-700 dark:text-pink-300">
                    {confirmedOrder.orderNumber}
                  </span>{' '}
                  confirmed &amp; sent to the seller!
                </p>
              </div>

              {/* Official Itemized Order Receipt */}
              <div className="rounded-2xl border-2 border-dashed border-pink-300/90 bg-[#FFF9FE] p-4 text-xs shadow-sm dark:border-pink-800/70 dark:bg-[#1E1430]">
                <div className="flex items-center justify-between border-b border-dashed border-purple-200 pb-3 dark:border-purple-800">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-pink-500" />
                    <div>
                      <p className="font-display text-xs font-extrabold uppercase tracking-wider text-purple-800 dark:text-pink-300">
                        Adopt Me Receipt
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(confirmedOrder.createdAt).toLocaleString('en-PH', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-slate-800 dark:text-slate-100">
                    {confirmedOrder.orderNumber}
                  </span>
                </div>

                {/* Customer & Fulfillment Info */}
                <div className="mt-3 space-y-1 border-b border-dashed border-purple-200 pb-3 text-[11px] dark:border-purple-800">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Customer</span>
                    <span className="font-semibold text-right text-slate-900 dark:text-white">
                      {confirmedOrder.customerName} ({confirmedOrder.customerPhone})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400 capitalize">
                      {confirmedOrder.items.some((item) => item.kind === 'product')
                        ? confirmedOrder.fulfillmentType
                        : 'Appointment'}
                    </span>
                    <span className="text-right text-slate-800 dark:text-slate-200">
                      {confirmedOrder.items.some((item) => item.kind === 'product')
                        ? `${confirmedOrder.shippingAddress}, ${confirmedOrder.city}`
                        : confirmedOrder.shippingAddress}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Payment</span>
                    <span className="font-semibold text-right text-slate-900 dark:text-white">
                      {confirmedOrder.paymentMethod} ({confirmedOrder.paymentGateway})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Ref No.</span>
                    <span className="font-mono-tabular text-right text-slate-700 dark:text-slate-300">
                      {confirmedOrder.paymentReference}
                    </span>
                  </div>
                </div>

                {/* Itemized Line Items */}
                <div className="mt-3 space-y-2 border-b border-dashed border-purple-200 pb-3 dark:border-purple-800">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-purple-700 dark:text-purple-300">
                    Items
                  </p>
                  {confirmedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-100">
                          {item.quantity}× {item.name}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.sellerName}
                          {item.bookingDate
                            ? ` · ${item.bookingDate} ${item.bookingTime || ''}`
                            : ''}
                        </p>
                      </div>
                      <span className="font-mono-tabular shrink-0 font-semibold text-slate-900 dark:text-white">
                        {formatPHP(item.itemTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Subtotal</span>
                    <span className="font-mono-tabular font-medium">
                      {formatPHP(confirmedOrder.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>
                      {confirmedOrder.items.some((item) => item.kind === 'product')
                        ? 'Shipping'
                        : 'Booking Fee'}
                    </span>
                    <span className="font-mono-tabular font-medium">
                      {confirmedOrder.shippingFee === 0
                        ? 'Free'
                        : formatPHP(confirmedOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-purple-200 pt-2 text-sm font-extrabold text-purple-900 dark:border-purple-800 dark:text-pink-200">
                    <span>Total Paid</span>
                    <span className="font-mono-tabular">
                      {formatPHP(confirmedOrder.totalPaid)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(confirmedOrder)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-pink-300 bg-pink-50 py-2.5 text-xs font-semibold text-pink-700 hover:bg-pink-100 transition-colors dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save Receipt</span>
                </button>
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

              {isServiceOnly ? (
                <div className="flex items-start gap-3 rounded-2xl border border-pink-200 bg-pink-50/70 p-3.5 dark:border-pink-900/50 dark:bg-pink-950/30">
                  <Store className="mt-0.5 h-4 w-4 shrink-0 text-pink-600 dark:text-pink-400" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      In-Clinic / Salon Appointment
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      Service bookings take place at the provider&apos;s clinic or salon at your selected time slot — no shipping needed.
                    </p>
                  </div>
                </div>
              ) : (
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
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {isServiceOnly ? 'Pet Parent Name' : 'Recipient Name'}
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

              {!isServiceOnly && fulfillmentType === 'delivery' && (
                <div className="space-y-3 rounded-2xl border border-purple-100 bg-purple-50/30 p-3.5 dark:border-purple-900/50 dark:bg-[#1E1730]/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-pink-500" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Delivery Address
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {savedAddress && !isAddressMatchesSaved && (
                        <button
                          type="button"
                          onClick={handleApplySavedAddress}
                          className="rounded-full border border-purple-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:bg-[#241C38] dark:text-purple-200"
                        >
                          Use Saved
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSaveAddress}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          isAddressMatchesSaved
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'border-pink-300 bg-pink-50 text-pink-700 hover:bg-pink-100 dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300'
                        }`}
                      >
                        {isAddressMatchesSaved ? (
                          <BookmarkCheck className="h-3 w-3" />
                        ) : (
                          <Bookmark className="h-3 w-3" />
                        )}
                        <span>{isAddressMatchesSaved ? 'Address Saved' : 'Save Address'}</span>
                      </button>
                    </div>
                  </div>

                  {addressSavedNotice && (
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {addressSavedNotice}
                    </p>
                  )}

                  {savedAddress && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-purple-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] text-slate-600 dark:border-purple-800/70 dark:bg-[#241C38] dark:text-slate-300">
                      <span className="truncate">
                        Saved: {savedAddress.shippingAddress}, {savedAddress.city} {savedAddress.postalCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearSavedAddress}
                        className="shrink-0 font-semibold text-rose-500 hover:text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Street / Unit / Barangay
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="h-10 w-full rounded-xl border border-purple-200 bg-white px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        City / Municipality
                      </label>
                      <input
                        type="text"
                        list="ph-checkout-cities"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Enter city or province"
                        className="h-10 w-full rounded-xl border border-purple-200 bg-white px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                      />
                      <datalist id="ph-checkout-cities">
                        {PHILIPPINE_CITIES.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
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
                        className="h-10 w-full rounded-xl border border-purple-200 bg-white px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Payment Method
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'GCash', label: 'GCash', icon: Smartphone },
                      { id: 'Maya', label: 'Maya', icon: Wallet },
                      { id: 'Card', label: 'Credit / Debit', icon: CreditCard },
                      {
                        id: 'COD',
                        label: isServiceOnly ? 'Pay at Clinic / Salon' : 'Cash on Delivery',
                        icon: isServiceOnly ? Store : Truck,
                      },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id)}
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        paymentMethod === id
                          ? 'border-pink-500 bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300'
                          : 'border-purple-200 bg-white text-slate-700 dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>
                    Safe checkout — no real payment or card data is stored.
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
                <span>
                  {isServiceOnly
                    ? 'Booking Fee (In-Clinic / Salon)'
                    : `Shipping (${effectiveFulfillment === 'pickup' ? 'Pickup' : 'Standard PH'})`}
                </span>
                <span className="font-mono-tabular font-semibold">
                  {shippingFee === 0 ? 'Free' : formatPHP(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-purple-200/70 pt-2 text-base font-bold text-slate-900 dark:border-purple-800 dark:text-white">
                <span>Total</span>
                <span className="font-mono-tabular">{formatPHP(total)}</span>
              </div>
            </div>

            {!user ? (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Please sign in to place an order or book a service.</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-3 text-sm font-semibold text-white shadow-md hover:opacity-95"
                >
                  Sign in to Checkout
                </button>
              </div>
            ) : step === 'cart' ? (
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

      {/* Pink Confetti Overlay on Order Placed */}
      {confettiPieces.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
          >
            {confettiPieces.map((piece) => (
              <motion.div
                key={piece.id}
                initial={{
                  y: -30,
                  x: 0,
                  opacity: 1,
                  rotate: piece.rotateFrom,
                  scale: 0.9,
                }}
                animate={{
                  y: '108vh',
                  x: [0, piece.driftX, -piece.driftX * 0.6, piece.driftX * 0.4],
                  opacity: [1, 1, 1, 0],
                  rotate: piece.rotateTo,
                  scale: [1, 1.1, 0.95],
                }}
                transition={{
                  duration: piece.duration,
                  delay: piece.delay,
                  ease: 'easeIn',
                }}
                style={{
                  position: 'absolute',
                  left: `${piece.leftPct}%`,
                  top: 0,
                  width: piece.shape === 'circle' ? piece.width : piece.width,
                  height: piece.shape === 'circle' ? piece.width : piece.height,
                  backgroundColor: piece.color,
                  borderRadius:
                    piece.shape === 'circle'
                      ? '9999px'
                      : piece.shape === 'pill'
                        ? '9999px'
                        : '2px',
                  boxShadow: '0 2px 6px rgba(236, 72, 153, 0.35)',
                }}
              />
            ))}
          </div>,
          document.body
        )}
    </div>
  );
};
