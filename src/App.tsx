import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Moon, PawPrint, Sun, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdoptSection } from './components/AdoptSection';
import { AuthModal } from './components/AuthModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { Hero } from './components/Hero';
import { LocatorSection } from './components/LocatorSection';
import { MarketplaceSection } from './components/MarketplaceSection';
import { MascotAvatar } from './components/Mascot';
import { Navbar, type AppView } from './components/Navbar';
import {
  CommunityReviewsSection,
  CustomerOrdersView,
  HowItWorksSection,
  SavedFavoritesView,
} from './components/OrdersAndSavedView';
import { SellerDashboard } from './components/SellerDashboard';
import type {
  AdoptablePet,
  BootstrapPayload,
  CartItem,
  CommissionRates,
  LocatorCategory,
  Order,
  OrderStatus,
  PhilippineCity,
  Place,
  Product,
  ServiceListing,
  User,
} from './types';
import { CITY_COORDINATES } from './utils/format';

export default function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [searchQuery, setSearchQuery] = useState('');

  // Theme following device preference with manual override option
  const [themeMode, setThemeMode] = useState<'system' | 'light' | 'dark'>('system');

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const isDark =
        themeMode === 'dark' || (themeMode === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', isDark);
    };
    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [themeMode]);

  // Persisted Browser State: Cart, Saved Places, Favorite Pets, User Session
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('adoptme_cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [savedPlaceIds, setSavedPlaceIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('adoptme_saved_places');
      return raw ? JSON.parse(raw) : ['plc-1'];
    } catch {
      return ['plc-1'];
    }
  });

  const [favoritePetIds, setFavoritePetIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('adoptme_favorite_pets');
      return raw ? JSON.parse(raw) : ['pet-1'];
    } catch {
      return ['pet-1'];
    }
  });

  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('adoptme_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    localStorage.setItem('adoptme_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('adoptme_saved_places', JSON.stringify(savedPlaceIds));
  }, [savedPlaceIds]);

  useEffect(() => {
    localStorage.setItem('adoptme_favorite_pets', JSON.stringify(favoritePetIds));
  }, [favoritePetIds]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('adoptme_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('adoptme_user');
    }
  }, [user]);

  // Locator State
  const [locatorCategory, setLocatorCategory] = useState<LocatorCategory | 'All'>('All');
  const [locatorCity, setLocatorCity] = useState<string>('All');
  const [only24Hours, setOnly24Hours] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );

  // Modals & Drawers
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [placeReviewTarget, setPlaceReviewTarget] = useState<Place | null>(null);
  const [placeRating, setPlaceRating] = useState(5);
  const [placeComment, setPlaceComment] = useState('');

  // Toast Notification
  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const fetchBootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bootstrap');
      const payload: BootstrapPayload = await res.json();
      setData(payload);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setUserCoords(CITY_COORDINATES.Manila);
      showToast('Browser geolocation unavailable — centered on Manila.');
      scrollToSection('locator');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocatorCity('All');
        showToast('Located your GPS coordinates!');
        scrollToSection('locator');
      },
      () => {
        const fallbackCity =
          locatorCity !== 'All' && locatorCity in CITY_COORDINATES
            ? locatorCity
            : 'Manila';
        setUserCoords(
          CITY_COORDINATES[fallbackCity as keyof typeof CITY_COORDINATES]
        );
        showToast(`GPS permission declined — showing places near ${fallbackCity}.`);
        scrollToSection('locator');
      },
      { timeout: 6000 }
    );
  };

  // Cart Handlers
  const handleAddProductToCart = (product: Product, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.kind === 'product' && i.productOrServiceId === product.id
      );
      if (existing) {
        return prev.map((i) =>
          i.id === existing.id
            ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) }
            : i
        );
      }
      return [
        ...prev,
        {
          id: `cart-${product.id}-${Date.now()}`,
          kind: 'product',
          productOrServiceId: product.id,
          sellerId: product.sellerId,
          sellerName: product.sellerName,
          name: product.name,
          categoryLabel: product.category,
          unitPrice: product.price,
          quantity,
          image: product.image,
          maxStock: product.stock,
        },
      ];
    });
    showToast(`Added ${product.name} to cart.`);
  };

  const handleBuyNowProduct = (product: Product, quantity: number) => {
    handleAddProductToCart(product, quantity);
    setCartOpen(true);
  };

  const handleBookService = (
    service: ServiceListing,
    bookingDate: string,
    bookingTime: string,
    petNotes: string
  ) => {
    setCart((prev) => [
      ...prev,
      {
        id: `cart-srv-${service.id}-${Date.now()}`,
        kind: 'service',
        productOrServiceId: service.id,
        sellerId: service.sellerId,
        sellerName: service.sellerName,
        name: service.name,
        categoryLabel: service.serviceType,
        unitPrice: service.price,
        quantity: 1,
        image: service.image,
        maxStock: 1,
        bookingDate,
        bookingTime,
        petNotes,
      },
    ]);
    showToast(`Booked ${service.serviceType} slot for ${bookingDate}.`);
    setCartOpen(true);
  };

  const handleUpdateCartQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== cartItemId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(item.maxStock, next) };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  // Saved Places & Favorite Pets
  const toggleSavePlace = (placeId: string) => {
    setSavedPlaceIds((prev) => {
      const exists = prev.includes(placeId);
      showToast(exists ? 'Removed from saved places.' : 'Saved place to your list!');
      return exists ? prev.filter((id) => id !== placeId) : [...prev, placeId];
    });
  };

  const toggleFavoritePet = (petId: string) => {
    setFavoritePetIds((prev) => {
      const exists = prev.includes(petId);
      showToast(exists ? 'Removed from favorites.' : 'Added pet to favorites!');
      return exists ? prev.filter((id) => id !== petId) : [...prev, petId];
    });
  };

  const savedPlaces = useMemo(
    () => (data ? data.places.filter((p) => savedPlaceIds.includes(p.id)) : []),
    [data, savedPlaceIds]
  );

  const favoritePets = useMemo(
    () => (data ? data.pets.filter((p) => favoritePetIds.includes(p.id)) : []),
    [data, favoritePetIds]
  );

  // API Mutations
  const handleOrderCreated = async (_newOrder: Order) => {
    await fetchBootstrap();
    showToast('Order placed! View live tracking anytime in My Orders.');
  };

  const handleAdvanceOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast(`Order updated to ${status}.`);
    }
  };

  const handleSubmitAdoption = async (payload: {
    petId: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    city: PhilippineCity;
    homeType: string;
    notes: string;
  }) => {
    const res = await fetch('/api/adoptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Adoption application sent to the shelter (0% platform fee)!');
    }
  };

  const handleSubmitReview = async (payload: {
    targetId: string;
    targetName: string;
    targetType: 'product' | 'service' | 'place';
    orderId?: string;
    rating: number;
    comment: string;
  }) => {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        customerId: user?.id || 'cust-demo',
        customerName: user?.name || 'Sofia Reyes',
      }),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Thank you! Verified review published.');
    }
  };

  const handleCreateProduct = async (payload: Partial<Product>) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Product published to marketplace!');
    }
  };

  const handleUpdateProduct = async (id: string, payload: Partial<Product>) => {
    const res = await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Product updated.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Product removed.');
    }
  };

  const handleCreateService = async (payload: Partial<ServiceListing>) => {
    const res = await fetch('/api/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Service slot published!');
    }
  };

  const handleDeleteService = async (id: string) => {
    const res = await fetch(`/api/services/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Service removed.');
    }
  };

  const handleRequestPayout = async (sellerId: string) => {
    const res = await fetch('/api/seller/payout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sellerId }),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Payout request submitted!');
    }
  };

  const handleUpdateSellerStatus = async (
    sellerId: string,
    status: 'approved' | 'rejected'
  ) => {
    const res = await fetch(`/api/admin/sellers/${sellerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast(`Seller marked as ${status}.`);
    }
  };

  const handleSaveCommissionRates = async (rates: CommissionRates) => {
    const res = await fetch('/api/admin/commissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rates),
    });
    if (res.ok) {
      await fetchBootstrap();
      showToast('Platform commission rates updated!');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F5FF] text-slate-900 dark:bg-[#110D1B] dark:text-slate-100">
      <Navbar
        user={user}
        cartCount={cartCount}
        savedCount={savedPlaceIds.length + favoritePetIds.length}
        activeView={activeView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          setActiveView('home');
          setTimeout(() => scrollToSection('marketplace'), 60);
        }}
        onNavigateSection={scrollToSection}
        onSwitchView={setActiveView}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'orders' && data ? (
          <CustomerOrdersView
            orders={data.orders}
            user={user}
            onBackHome={() => setActiveView('home')}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onSubmitOrderReview={handleSubmitReview}
          />
        ) : activeView === 'saved' && data ? (
          <SavedFavoritesView
            savedPlaces={savedPlaces}
            favoritePets={favoritePets}
            onBackHome={() => setActiveView('home')}
            onRemovePlace={toggleSavePlace}
            onRemovePet={toggleFavoritePet}
          />
        ) : activeView === 'seller' && data && user ? (
          <SellerDashboard
            user={user}
            sellers={data.sellers}
            products={data.products}
            services={data.services}
            orders={data.orders}
            payouts={data.payouts}
            commissionRates={data.commissionRates}
            onBackHome={() => setActiveView('home')}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onCreateService={handleCreateService}
            onDeleteService={handleDeleteService}
            onUpdateOrderStatus={handleAdvanceOrderStatus}
            onRequestPayout={handleRequestPayout}
          />
        ) : activeView === 'admin' && data ? (
          <AdminDashboard
            sellers={data.sellers}
            products={data.products}
            orders={data.orders}
            commissionRates={data.commissionRates}
            onBackHome={() => setActiveView('home')}
            onUpdateSellerStatus={handleUpdateSellerStatus}
            onSaveCommissionRates={handleSaveCommissionRates}
          />
        ) : (
          <>
            <Hero
              selectedCity={locatorCity}
              onCitySearch={(city) => {
                setLocatorCity(city);
                setOnly24Hours(false);
                scrollToSection('locator');
              }}
              onUseMyLocation={handleUseMyLocation}
              onSelectCategory={(category) => {
                setLocatorCategory(category);
                setOnly24Hours(false);
                scrollToSection('locator');
              }}
              onEmergencyVetSearch={() => {
                setLocatorCategory('Veterinary Clinic');
                setLocatorCity('All');
                setOnly24Hours(true);
                showToast('Filtered to 24-hour emergency veterinary clinics.');
                scrollToSection('locator');
              }}
              onBrowseMarketplace={() => scrollToSection('marketplace')}
            />

            {data && (
              <>
                <LocatorSection
                  places={data.places}
                  reviews={data.reviews}
                  savedPlaceIds={savedPlaceIds}
                  activeCategory={locatorCategory}
                  activeCity={locatorCity}
                  only24Hours={only24Hours}
                  userCoords={userCoords}
                  onCategoryChange={setLocatorCategory}
                  onCityChange={setLocatorCity}
                  onToggle24Hours={setOnly24Hours}
                  onUseMyLocation={handleUseMyLocation}
                  onToggleSavePlace={toggleSavePlace}
                  onOpenPlaceReview={(place) => {
                    setPlaceReviewTarget(place);
                    setPlaceRating(5);
                    setPlaceComment('');
                  }}
                />

                <MarketplaceSection
                  products={data.products}
                  services={data.services}
                  reviews={data.reviews}
                  searchQuery={searchQuery}
                  userCoords={userCoords}
                  loading={loading}
                  onAddProductToCart={handleAddProductToCart}
                  onBuyNowProduct={handleBuyNowProduct}
                  onBookService={handleBookService}
                />

                <AdoptSection
                  pets={data.pets}
                  favoritePetIds={favoritePetIds}
                  onToggleFavoritePet={toggleFavoritePet}
                  onSubmitAdoption={handleSubmitAdoption}
                />

                <HowItWorksSection />
                <CommunityReviewsSection reviews={data.reviews} />
              </>
            )}
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-purple-200/70 bg-white py-10 dark:border-purple-900/50 dark:bg-[#140F21]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <MascotAvatar size="sm" />
            <div>
              <p className="font-display text-base font-extrabold bg-gradient-to-r from-[#ec4899] to-[#7c3aed] bg-clip-text text-transparent">
                Adopt Me Philippines
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pet marketplace, clinic locator & 0%-fee adoption hub · Manila, QC, Cebu &
                Davao
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="hover:text-pink-600"
            >
              Track Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveView('saved')}
              className="hover:text-pink-600"
            >
              Saved & Favorites
            </button>
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="hover:text-pink-600"
            >
              Seller / Admin Demo
            </button>

            <div className="inline-flex items-center gap-1 rounded-full border border-purple-200 p-1 dark:border-purple-800">
              <button
                type="button"
                onClick={() => setThemeMode('light')}
                aria-label="Light mode"
                className={`rounded-full p-1.5 ${
                  themeMode === 'light'
                    ? 'bg-purple-100 text-purple-700'
                    : 'text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('system')}
                className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                  themeMode === 'system'
                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-200'
                    : 'text-slate-500'
                }`}
              >
                Auto
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('dark')}
                aria-label="Dark mode"
                className={`rounded-full p-1.5 ${
                  themeMode === 'dark'
                    ? 'bg-purple-900 text-pink-300'
                    : 'text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Cart & Checkout Slide-over */}
      <CartCheckoutDrawer
        open={cartOpen}
        cart={cart}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOrderCreated={handleOrderCreated}
        onBrowseProducts={() => {
          setActiveView('home');
          setTimeout(() => scrollToSection('marketplace'), 60);
        }}
        onTrackOrder={() => setActiveView('orders')}
      />

      {/* Auth / Role Modal */}
      <AuthModal
        open={authOpen}
        currentUser={user}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          showToast(`Signed in as ${authenticatedUser.name}`);
          if (authenticatedUser.role === 'seller') {
            setActiveView('seller');
          } else if (authenticatedUser.role === 'admin') {
            setActiveView('admin');
          } else {
            setActiveView('home');
          }
        }}
        onLogout={() => {
          setUser(null);
          setActiveView('home');
          showToast('Signed out.');
        }}
      />

      {/* Place / Clinic Review Modal */}
      {placeReviewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await handleSubmitReview({
                targetId: placeReviewTarget.id,
                targetName: placeReviewTarget.name,
                targetType: 'place',
                rating: placeRating,
                comment: placeComment,
              });
              setPlaceReviewTarget(null);
            }}
            className="relative w-full max-w-md rounded-3xl border border-purple-200 bg-white p-6 shadow-2xl dark:border-purple-900 dark:bg-[#1B152A]"
          >
            <button
              type="button"
              onClick={() => setPlaceReviewTarget(null)}
              aria-label="Close clinic review modal"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-purple-200 text-slate-500 dark:border-purple-800"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-xs font-medium text-purple-600 dark:text-purple-300">
              {placeReviewTarget.category} · {placeReviewTarget.city}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              Review {placeReviewTarget.name}
            </h3>
            <div className="mt-3 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPlaceRating(s)}
                  className={`text-xl ${
                    s <= placeRating ? 'text-amber-400' : 'text-slate-300'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={placeComment}
              onChange={(e) => setPlaceComment(e.target.value)}
              placeholder="Share your visit or consultation experience..."
              className="mt-3 w-full rounded-xl border border-purple-200 bg-purple-50/40 p-3 text-sm text-slate-900 focus:outline-none dark:border-purple-800 dark:bg-[#241C38] dark:text-white"
            />
            <button
              type="submit"
              className="mt-4 w-full rounded-full bg-gradient-to-r from-[#ec4899] to-[#7c3aed] py-2.5 text-sm font-semibold text-white"
            >
              Submit Clinic Review
            </button>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border border-purple-200 bg-white px-4 py-3 text-xs font-semibold text-slate-900 shadow-xl dark:border-purple-800 dark:bg-[#231B36] dark:text-white"
        >
          <CheckCircle2 className="h-4 w-4 text-pink-500 shrink-0" />
          <span>{toast}</span>
          <PawPrint className="h-3.5 w-3.5 text-purple-500 shrink-0" />
        </div>
      )}
    </div>
  );
}
