import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Cat,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqCategory {
  title: string;
  items: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    title: 'product',
    items: [
      {
        id: 'prod-1',
        question: 'how do i take care of my pet food, treats & vitamins?',
        answer:
          'Store dry kibble and freeze-dried treats in an airtight container away from direct Philippine heat and humidity. Check the feeding guide on each product card and consult a local vet via our Pet Care Locator for personalized portions.',
      },
      {
        id: 'prod-2',
        question: 'how do i take care of collars, leashes & pet beds?',
        answer:
          'Hand-wash fabric collars, harnesses, and removable bed covers with mild pet-safe soap, then air-dry completely. Wipe waterproof tags and bowls with warm water weekly.',
      },
      {
        id: 'prod-3',
        question: 'what if my Adopt Me order arrived damaged or incomplete?',
        answer:
          'Open My Orders in the top bar, check your order number, and reach out within 48 hours using the Contact Support button below with a photo so the seller can arrange a replacement or refund.',
      },
    ],
  },
  {
    title: 'shipping',
    items: [
      {
        id: 'ship-1',
        question: 'how long will it take to ship my order?',
        answer:
          'Metro Manila orders typically arrive within 1–3 business days, Luzon provincial orders in 3–5 days, and Visayas or Mindanao deliveries in 4–7 days.',
      },
      {
        id: 'ship-2',
        question: 'how can i track my order?',
        answer:
          'Tap the Orders bag icon in the top navigation bar (or Track Orders in the footer) to view live 4-step tracking: Placed, Preparing, Out for delivery, and Delivered.',
      },
      {
        id: 'ship-3',
        question: 'how do i find my order confirmation?',
        answer:
          'Your order number (e.g., ADM-2026-XXXX) appears immediately after checkout and stays saved in My Orders whenever you sign in.',
      },
      {
        id: 'ship-4',
        question: 'do you deliver nationwide across the philippines?',
        answer:
          'Yes! Approved Philippine pet shops ship across Luzon, Visayas, and Mindanao—including Metro Manila, Cebu, Davao, Iloilo, Baguio, and nearby provinces.',
      },
      {
        id: 'ship-5',
        question: 'how much does shipping cost?',
        answer:
          'Standard flat-rate delivery is shown clearly at checkout before you pay, and service bookings (grooming, vet check-ups, boarding) have zero shipping fee.',
      },
      {
        id: 'ship-6',
        question: 'what payment methods are accepted?',
        answer:
          'You can check out using GCash, Maya, Credit/Debit Card, or Cash on Delivery (COD) for eligible items.',
      },
      {
        id: 'ship-7',
        question: 'what if i refuse my package or miss the rider?',
        answer:
          'Couriers usually attempt redelivery up to 2 times. If a Cash on Delivery parcel is refused without a valid issue, the order returns to the local seller and may be cancelled.',
      },
    ],
  },
  {
    title: 'locator & adoption',
    items: [
      {
        id: 'loc-1',
        question: 'how do i fix my map pin if GPS shows the wrong area?',
        answer:
          'Desktop Wi-Fi networks sometimes report your internet provider city instead of your street. Tap "Pin Where I Am" right on the Pet Care Locator map, click your real neighborhood, or drag the purple "You are here" pin anytime.',
      },
      {
        id: 'loc-2',
        question: 'how does 0%-commission pet adoption work?',
        answer:
          'Adopt Me charges 0% platform fee on pet adoptions. Submit an adoption application directly in the Adopt section and coordinate meet-and-greets with the verified shelter.',
      },
    ],
  },
];

interface ContactFaqSectionProps {
  onBackHome: () => void;
  onJumpToLocator: () => void;
  onEmergencyVet: () => void;
  onOpenPrivacy: () => void;
  onNotify: (msg: string) => void;
}

interface ChuchayMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const CHUCHAY_INITIAL_MESSAGE: ChuchayMessage = {
  id: 'chuchay-welcome',
  role: 'model',
  text: "Meow-lo! I'm Chuchay, your Adopt Me AI pet-care helper. Ask me about treats, shipping, orders, 0% adoption, or nearby 24/7 vets!",
};

const CHUCHAY_QUICK_PROMPTS = [
  '24/7 vet in Quezon City?',
  'How much is shipping?',
  'How does 0% adoption work?',
  'Fix wrong GPS map pin',
];

export const ContactFaqSection: React.FC<ContactFaqSectionProps> = ({
  onBackHome,
  onJumpToLocator,
  onEmergencyVet,
  onOpenPrivacy,
  onNotify,
}) => {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [showContactForm, setShowContactForm] = useState(false);
  const [showChuchayChat, setShowChuchayChat] = useState(false);
  const [chuchayMessages, setChuchayMessages] = useState<ChuchayMessage[]>([
    CHUCHAY_INITIAL_MESSAGE,
  ]);
  const [chuchayInput, setChuchayInput] = useState('');
  const [chuchayLoading, setChuchayLoading] = useState(false);
  const [chuchayError, setChuchayError] = useState<string | null>(null);
  const chuchayScrollRef = useRef<HTMLDivElement | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAskChuchay = async (promptText?: string) => {
    const query = (promptText ?? chuchayInput).trim();
    if (!query || chuchayLoading) return;

    const userMsg: ChuchayMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
    };

    const nextHistory = [...chuchayMessages, userMsg];
    setChuchayMessages(nextHistory);
    if (!promptText) setChuchayInput('');
    setChuchayLoading(true);
    setChuchayError(null);

    try {
      const res = await fetch('/api/chuchay/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: chuchayMessages
            .filter((m) => m.id !== 'chuchay-welcome')
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        throw new Error(
          data.error || 'Chuchay could not respond right now. Please try again.'
        );
      }

      const modelMsg: ChuchayMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply,
      };
      setChuchayMessages((prev) => [...prev, modelMsg]);
      window.setTimeout(() => {
        chuchayScrollRef.current?.scrollTo({
          top: chuchayScrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }, 60);
    } catch (err: unknown) {
      setChuchayError(
        err instanceof Error
          ? err.message
          : 'Could not reach Chuchay AI. Please try again.'
      );
    } finally {
      setChuchayLoading(false);
    }
  };

  const handleSendContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactMessage.trim()) return;
    onNotify('Thanks! Your message has been sent to Adopt Me support.');
    setContactName('');
    setContactEmail('');
    setContactMessage('');
    setShowContactForm(false);
  };

  return (
    <section id="contact-faqs" className="py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:text-pink-600 dark:text-purple-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Storefront</span>
        </button>
        <div className="rounded-3xl border border-purple-300/80 bg-[#FDF7FF]/95 p-6 shadow-sm sm:p-10 dark:border-purple-800/60 dark:bg-[#221138]">
          {/* Title & Quick Action Buttons */}
          <div className="flex flex-col gap-4 border-b border-purple-200/80 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-purple-800/60">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                contact / faq&apos;s
              </h2>
              <p className="mt-1 text-sm text-slate-700 dark:text-purple-100/80">
                Tap any question button below for quick answers, or message our care team.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowChuchayChat((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{showChuchayChat ? 'Hide Chuchay AI' : 'Ask Chuchay AI'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowContactForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-pink-300 bg-pink-50 px-3.5 py-2 text-xs font-semibold text-pink-700 hover:bg-pink-100 transition-colors dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{showContactForm ? 'Hide Contact Form' : 'Contact Support'}</span>
              </button>
              <button
                type="button"
                onClick={onJumpToLocator}
                className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-purple-700 hover:border-pink-400 transition-colors dark:border-purple-800 dark:bg-[#1B152A] dark:text-purple-300"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Locate Map</span>
              </button>
              <button
                type="button"
                onClick={onEmergencyVet}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Stethoscope className="h-3.5 w-3.5" />
                <span>24/7 Vet Help</span>
              </button>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-purple-700 hover:border-pink-400 transition-colors dark:border-purple-800 dark:bg-[#1B152A] dark:text-purple-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Privacy Policy</span>
              </button>
            </div>
          </div>

          {/* Chuchay AI Assistant Panel */}
          {showChuchayChat && (
            <div className="mt-6 rounded-2xl border border-pink-200 bg-gradient-to-br from-pink-50/90 via-purple-50/70 to-white p-4 sm:p-5 dark:border-pink-900/50 dark:from-[#2A153E] dark:via-[#1E1330] dark:to-[#1B152A]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-200/70 pb-3 dark:border-purple-800/60">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white shadow-sm">
                    <Cat className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Chuchay · Adopt Me AI
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-300">
                      Instant help for orders, pet care, 0% adoption &amp; local clinics
                    </p>
                  </div>
                </div>
                {chuchayMessages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChuchayMessages([CHUCHAY_INITIAL_MESSAGE]);
                      setChuchayError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-rose-600 dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-300"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear Chat</span>
                  </button>
                )}
              </div>

              <div
                ref={chuchayScrollRef}
                className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1"
              >
                {chuchayMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-[#ec4899] to-[#7c3aed] text-white shadow-sm'
                          : 'border border-purple-200/80 bg-white text-slate-800 shadow-sm dark:border-purple-800 dark:bg-[#241C38] dark:text-slate-100'
                      }`}
                    >
                      {msg.role === 'model' && (
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-pink-600 dark:text-pink-300">
                          Chuchay
                        </span>
                      )}
                      {msg.text}
                    </div>
                  </div>
                ))}

                {chuchayLoading && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-purple-200 bg-white px-3.5 py-2 text-xs text-purple-700 dark:border-purple-800 dark:bg-[#241C38] dark:text-purple-200">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-pink-500" />
                      <span>Chuchay is thinking...</span>
                    </div>
                  </div>
                )}
              </div>

              {chuchayError && (
                <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  {chuchayError}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {CHUCHAY_QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={chuchayLoading}
                    onClick={() => handleAskChuchay(q)}
                    className="rounded-full border border-purple-200 bg-white px-2.5 py-1 text-[11px] font-medium text-purple-700 hover:border-pink-400 hover:bg-pink-50 disabled:opacity-50 dark:border-purple-800 dark:bg-[#241C38] dark:text-purple-200"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskChuchay();
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={chuchayInput}
                  onChange={(e) => setChuchayInput(e.target.value)}
                  placeholder="Ask Chuchay anything about pet care, orders, or clinics..."
                  className="h-10 flex-1 rounded-full border border-purple-200 bg-white px-4 text-xs text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={chuchayLoading || !chuchayInput.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-4 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Ask</span>
                </button>
              </form>
            </div>
          )}

          {/* Optional Collapsible Contact Message Box */}
          {showContactForm && (
            <form
              onSubmit={handleSendContact}
              className="mt-6 rounded-2xl border border-purple-200 bg-purple-50/70 p-5 dark:border-purple-800 dark:bg-[#1B152A]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-700 dark:text-purple-300">
                <Mail className="h-4 w-4 text-pink-500" />
                <span>Send us a quick message</span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Email or mobile number"
                  className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
                />
              </div>
              <textarea
                required
                rows={3}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="Ask about an order, delivery, adoption, or clinic listing..."
                className="mt-3 w-full rounded-xl border border-purple-200 bg-white p-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
              />
              <button
                type="submit"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Message</span>
              </button>
            </form>
          )}

          {/* Accordion Question Buttons (Matching Reference Style) */}
          <div className="mt-7 space-y-8">
            {FAQ_CATEGORIES.map((category) => (
              <div key={category.title}>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {category.title}
                </h3>

                <div className="mt-3 space-y-2">
                  {category.items.map((item) => {
                    const isOpen = Boolean(openIds[item.id]);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-purple-200/70 bg-white/85 transition-colors hover:border-pink-300 dark:border-purple-900/50 dark:bg-[#1B152A]"
                      >
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-slate-800 transition-colors hover:text-pink-600 dark:text-slate-100 dark:hover:text-pink-300"
                        >
                          <Play
                            className={`h-3 w-3 shrink-0 fill-current text-pink-500 transition-transform duration-200 ${
                              isOpen ? 'rotate-90 text-purple-600 dark:text-purple-300' : ''
                            }`}
                          />
                          <span>{item.question}</span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-purple-100/80 px-10 py-3 text-xs leading-relaxed text-slate-600 dark:border-purple-900/40 dark:text-slate-300">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
