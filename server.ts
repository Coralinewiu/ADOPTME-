import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createInitialStore, IMG, type AppStore } from './server/store';
import { getCityCoordinates } from './src/utils/format';
import type {
  AdoptablePet,
  AdoptionApplication,
  CommissionRates,
  Order,
  OrderItem,
  OrderStatus,
  PayoutRequest,
  PhilippineCity,
  Product,
  ProductCategory,
  Review,
  ServiceListing,
  UserRole,
} from './src/types';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// In-memory prototype store seeded with realistic Philippine pet commerce data
const store: AppStore = createInitialStore();

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/bootstrap', (_req, res) => {
  res.json(store);
});

// Mock Authentication & Role Sign-up
app.post('/api/auth/login', (req, res) => {
  const { email, name, role, city } = req.body as {
    email?: string;
    name?: string;
    role?: UserRole;
    city?: PhilippineCity;
  };
  const chosenRole: UserRole = role || 'customer';
  const cleanEmail = (email || 'sofia@adoptme.ph').trim();
  const displayName =
    name?.trim() ||
    (chosenRole === 'admin'
      ? 'Platform Admin'
      : chosenRole === 'seller'
        ? 'Clarisse Mendoza (PawBistro Manila)'
        : 'Sofia Reyes');

  res.json({
    id:
      chosenRole === 'admin'
        ? 'admin-1'
        : chosenRole === 'seller'
          ? 'seller-user-1'
          : 'cust-demo',
    name: displayName,
    email: cleanEmail,
    role: chosenRole,
    city: city || 'Manila',
    sellerId: chosenRole === 'seller' ? 'sel-1' : undefined,
  });
});

app.post('/api/auth/register', (req, res) => {
  const { email, name, role, city, businessName, businessCategory } = req.body;
  const chosenRole: UserRole = role || 'customer';
  let sellerId: string | undefined;

  if (chosenRole === 'seller') {
    sellerId = `sel-${Date.now()}`;
    store.sellers.unshift({
      id: sellerId,
      businessName: businessName || `${name}'s Pet Shop`,
      ownerName: name || 'New Seller',
      category: businessCategory || 'Pet Store',
      city: city || 'Manila',
      status: 'pending',
      rating: 5.0,
      joinedAt: new Date().toISOString().slice(0, 10),
      availableBalance: 0,
      totalWithdrawn: 0,
    });
  }

  res.status(201).json({
    id: `usr-${Date.now()}`,
    name: name || 'Pet Lover',
    email: email || 'user@adoptme.ph',
    role: chosenRole,
    city: city || 'Manila',
    sellerId,
  });
});

// Seller Product CRUD
app.post('/api/products', (req, res) => {
  const body = req.body as Partial<Product>;
  const seller = store.sellers.find((s) => s.id === body.sellerId) || store.sellers[0];
  if (seller.status === 'rejected') {
    res.status(403).json({
      error: 'Your business account was rejected and cannot publish listings.',
    });
    return;
  }
  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    sellerId: seller.id,
    sellerName: seller.businessName,
    name: body.name || 'New Pet Item',
    category: (body.category as ProductCategory) || 'Cat food',
    price: Number(body.price) || 250,
    stock: Number(body.stock) || 10,
    rating: 5.0,
    reviewCount: 0,
    city: seller.city,
    lat: getCityCoordinates(seller.city).lat,
    lng: getCityCoordinates(seller.city).lng,
    image: body.image || IMG.catFood,
    description:
      body.description || 'Quality pet supply listed on Adopt Me Philippines.',
    kind: 'product',
  };
  store.products.unshift(newProduct);
  res.status(201).json(newProduct);
});

app.patch('/api/products/:id', (req, res) => {
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  store.products[idx] = {
    ...store.products[idx],
    ...req.body,
    price: req.body.price !== undefined ? Number(req.body.price) : store.products[idx].price,
    stock: req.body.stock !== undefined ? Number(req.body.stock) : store.products[idx].stock,
  };
  res.json(store.products[idx]);
});

app.delete('/api/products/:id', (req, res) => {
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const [removed] = store.products.splice(idx, 1);
  res.json({ deleted: removed.id });
});

// Seller Service CRUD
app.post('/api/services', (req, res) => {
  const body = req.body as Partial<ServiceListing>;
  const seller = store.sellers.find((s) => s.id === body.sellerId) || store.sellers[0];
  if (seller.status === 'rejected') {
    res.status(403).json({
      error: 'Your business account was rejected and cannot publish services.',
    });
    return;
  }
  const newService: ServiceListing = {
    id: `srv-${Date.now()}`,
    sellerId: seller.id,
    sellerName: seller.businessName,
    name: body.name || 'Pet Care Service',
    serviceType: body.serviceType || 'Grooming',
    price: Number(body.price) || 650,
    durationLabel: body.durationLabel || '60 mins',
    rating: 5.0,
    city: seller.city,
    image: body.image || IMG.bedGrooming,
    description: body.description || 'Trusted local pet service booking.',
    kind: 'service',
  };
  store.services.unshift(newService);
  res.status(201).json(newService);
});

app.delete('/api/services/:id', (req, res) => {
  const idx = store.services.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Service not found' });
    return;
  }
  const [removed] = store.services.splice(idx, 1);
  res.json({ deleted: removed.id });
});

// Place Order or Service Booking with Automated Commission Calculation
app.post('/api/orders', (req, res) => {
  const {
    customerId,
    customerName,
    customerPhone,
    fulfillmentType,
    shippingAddress,
    city,
    postalCode,
    paymentMethod,
    paymentReference,
    paymentGateway,
    items,
  } = req.body;

  if (!customerId || typeof customerId !== 'string' || !customerId.trim() || customerId === 'guest') {
    res.status(401).json({ error: 'Please sign in to place an order.' });
    return;
  }

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Order must contain at least one item' });
    return;
  }

  const hasUnavailableSeller = items.some((rawItem: any) => {
    const seller = store.sellers.find((s) => s.id === rawItem.sellerId);
    return !seller || seller.status !== 'approved';
  });
  if (hasUnavailableSeller) {
    res.status(400).json({
      error: 'One or more items in your cart belong to an inactive or rejected seller.',
    });
    return;
  }

  let subtotal = 0;
  let totalCommission = 0;
  let totalSellerPayout = 0;

  const calculatedItems: OrderItem[] = items.map((rawItem: any) => {
    const qty = Math.max(1, Number(rawItem.quantity) || 1);
    const unitPrice = Number(rawItem.unitPrice) || 0;
    const itemTotal = unitPrice * qty;
    const rate =
      rawItem.kind === 'service'
        ? store.commissionRates.services
        : store.commissionRates.products;
    const platformCommission = Math.round((itemTotal * rate) / 100);
    const sellerPayout = itemTotal - platformCommission;

    subtotal += itemTotal;
    totalCommission += platformCommission;
    totalSellerPayout += sellerPayout;

    // Decrement product stock if product
    if (rawItem.kind === 'product') {
      const prod = store.products.find((p) => p.id === rawItem.productOrServiceId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - qty);
      }
    }

    // Credit seller available balance
    const seller = store.sellers.find((s) => s.id === rawItem.sellerId);
    if (seller) {
      seller.availableBalance += sellerPayout;
    }

    return {
      itemId: rawItem.productOrServiceId,
      kind: rawItem.kind,
      name: rawItem.name,
      categoryLabel: rawItem.categoryLabel,
      sellerId: rawItem.sellerId,
      sellerName: rawItem.sellerName,
      unitPrice,
      quantity: qty,
      itemTotal,
      commissionRate: rate,
      platformCommission,
      sellerPayout,
      image: rawItem.image,
      bookingDate: rawItem.bookingDate,
      bookingTime: rawItem.bookingTime,
      petNotes: rawItem.petNotes,
    };
  });

  const hasProduct = calculatedItems.some((i) => i.kind === 'product');
  const shippingFee =
    fulfillmentType === 'pickup' || !hasProduct || subtotal >= 1500 ? 0 : 85;
  const totalPaid = subtotal + shippingFee;

  const orderNumber = `AM-PH-${Math.floor(1050 + Math.random() * 8900)}`;
  const newOrder: Order = {
    id: `ord-${Date.now()}`,
    orderNumber,
    customerId: customerId.trim(),
    customerName: customerName || 'Adopt Me Customer',
    customerPhone: customerPhone || '+63 917 000 0000',
    fulfillmentType: fulfillmentType || 'delivery',
    shippingAddress: shippingAddress || 'Manila, Philippines',
    city: city || 'Manila',
    postalCode: postalCode || '1000',
    paymentMethod: paymentMethod || 'GCash',
    paymentReference: paymentReference || `REF-${Date.now()}`,
    paymentGateway: paymentGateway || 'PayMongo',
    shippingFee,
    subtotal,
    totalPaid,
    totalCommission,
    totalSellerPayout,
    status: 'Placed',
    createdAt: new Date().toISOString(),
    items: calculatedItems,
    hasReviewed: false,
  };

  store.orders.unshift(newOrder);
  res.status(201).json({ order: newOrder, sellers: store.sellers, products: store.products });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { status } = req.body as { status: OrderStatus };
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  order.status = status;
  res.json(order);
});

// Reviews & Ratings (only for completed/verified experiences)
app.post('/api/reviews', (req, res) => {
  const { targetId, targetName, targetType, customerId, customerName, orderId, rating, comment } =
    req.body;

  const newReview: Review = {
    id: `rev-${Date.now()}`,
    targetId,
    targetName,
    targetType: targetType || 'product',
    customerId: customerId || 'cust-demo',
    customerName: customerName || 'Verified Pet Parent',
    orderId,
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    comment: comment || '',
    createdAt: new Date().toISOString().slice(0, 10),
    verifiedPurchase: true,
  };

  store.reviews.unshift(newReview);

  if (orderId) {
    const ord = store.orders.find((o) => o.id === orderId);
    if (ord) ord.hasReviewed = true;
  }

  // Update rating on product or place
  if (targetType === 'product') {
    const prod = store.products.find((p) => p.id === targetId);
    if (prod) {
      const totalScore = prod.rating * prod.reviewCount + newReview.rating;
      prod.reviewCount += 1;
      prod.rating = Math.round((totalScore / prod.reviewCount) * 10) / 10;
    }
  } else if (targetType === 'place') {
    const place = store.places.find((p) => p.id === targetId);
    if (place) {
      const totalScore = place.rating * place.reviewCount + newReview.rating;
      place.reviewCount += 1;
      place.rating = Math.round((totalScore / place.reviewCount) * 10) / 10;
    }
  }

  res.status(201).json({
    review: newReview,
    products: store.products,
    places: store.places,
    orders: store.orders,
  });
});

// Pet Adoption Inquiry (0% platform commission — optional shelter fee goes 100% to shelter)
app.post('/api/adoptions', (req, res) => {
  const { petId, applicantName, applicantEmail, applicantPhone, city, homeType, notes } =
    req.body;
  const pet: AdoptablePet | undefined = store.pets.find((p) => p.id === petId);
  if (!pet) {
    res.status(404).json({ error: 'Pet not found' });
    return;
  }

  pet.status = 'Application Pending';

  const application: AdoptionApplication = {
    id: `adopt-${Date.now()}`,
    petId: pet.id,
    petName: pet.name,
    applicantName: applicantName || 'Pet Adopter',
    applicantEmail: applicantEmail || 'adopter@adoptme.ph',
    applicantPhone: applicantPhone || '+63 917 000 0000',
    city: city || pet.city,
    homeType: homeType || 'Condo / House',
    notes: notes || '',
    shelterFee: pet.adoptionFee,
    platformCommission: 0,
    submittedAt: new Date().toISOString().slice(0, 10),
  };

  store.adoptionApplications.unshift(application);
  res.status(201).json({ application, pets: store.pets });
});

// Seller Payout Request
app.post('/api/seller/payout', (req, res) => {
  const { sellerId, payoutMethod, accountName, accountNumber } = req.body;
  const seller = store.sellers.find((s) => s.id === sellerId);
  if (!seller) {
    res.status(404).json({ error: 'Seller not found' });
    return;
  }
  if (seller.availableBalance <= 0) {
    res.status(400).json({ error: 'No available balance to withdraw' });
    return;
  }

  const method =
    payoutMethod === 'Maya' || payoutMethod === 'Bank Transfer'
      ? payoutMethod
      : 'GCash';
  const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  const refPrefix =
    method === 'Maya' ? 'MYA' : method === 'Bank Transfer' ? 'BNK' : 'GCS';

  const amount = seller.availableBalance;
  seller.availableBalance = 0;
  seller.totalWithdrawn += amount;

  const payout: PayoutRequest = {
    id: `pay-${Date.now()}`,
    sellerId: seller.id,
    sellerName: seller.businessName,
    amount,
    payoutMethod: method,
    accountName:
      typeof accountName === 'string' && accountName.trim()
        ? accountName.trim()
        : seller.businessName,
    accountNumber: typeof accountNumber === 'string' ? accountNumber.trim() : '',
    referenceNumber: `PAY-${refPrefix}-${suffix}`,
    status: 'Processing',
    requestedAt: new Date().toISOString().slice(0, 10),
  };
  store.payouts.unshift(payout);

  res.status(201).json({ payout, seller, payouts: store.payouts });
});

// Seller: Set or Update Business Location & Map Pin
app.put('/api/seller/location', (req, res) => {
  const {
    sellerId,
    city,
    address,
    phone,
    hoursLabel,
    is24Hours,
    lat,
    lng,
    category,
  } = req.body as {
    sellerId?: string;
    city?: string;
    address?: string;
    phone?: string;
    hoursLabel?: string;
    is24Hours?: boolean;
    lat?: number;
    lng?: number;
    category?: Product['category'] | any;
  };

  const seller = store.sellers.find((s) => s.id === sellerId);
  if (!seller) {
    res.status(404).json({ error: 'Seller not found' });
    return;
  }
  if (seller.status === 'rejected') {
    res.status(403).json({
      error: 'Rejected businesses cannot update public storefront locations.',
    });
    return;
  }

  const cleanCity = (city || seller.city || 'Manila').trim();
  const fallbackCoords = getCityCoordinates(cleanCity);
  const resolvedLat =
    lat !== undefined && !Number.isNaN(Number(lat)) && Number(lat) !== 0
      ? Number(lat)
      : fallbackCoords.lat;
  const resolvedLng =
    lng !== undefined && !Number.isNaN(Number(lng)) && Number(lng) !== 0
      ? Number(lng)
      : fallbackCoords.lng;

  seller.city = cleanCity;
  if (category) {
    seller.category = category;
  }

  store.products.forEach((p) => {
    if (p.sellerId === seller.id) {
      p.city = cleanCity;
      p.lat = resolvedLat;
      p.lng = resolvedLng;
    }
  });
  store.services.forEach((s) => {
    if (s.sellerId === seller.id) {
      s.city = cleanCity;
    }
  });

  let place = store.places.find((pl) => pl.sellerId === seller.id);
  const cleanAddress = (address || `${cleanCity}, Philippines`).trim();
  const cleanPhone = (phone || '+63 917 000 0000').trim();
  const cleanHours = is24Hours
    ? 'Open 24 Hours'
    : (hoursLabel || '9:00 AM – 8:00 PM').trim();

  if (place) {
    place.name = seller.businessName;
    place.category = seller.category;
    place.city = cleanCity;
    place.address = cleanAddress;
    place.phone = cleanPhone;
    place.lat = resolvedLat;
    place.lng = resolvedLng;
    place.is24Hours = Boolean(is24Hours);
    place.hoursLabel = cleanHours;
  } else {
    place = {
      id: `plc-${Date.now()}`,
      name: seller.businessName,
      category: seller.category,
      city: cleanCity,
      address: cleanAddress,
      lat: resolvedLat,
      lng: resolvedLng,
      phone: cleanPhone,
      rating: seller.rating || 5.0,
      reviewCount: 0,
      isOpen: true,
      is24Hours: Boolean(is24Hours),
      hoursLabel: cleanHours,
      sellerId: seller.id,
    };
    store.places.unshift(place);
  }

  res.json({
    seller,
    place,
    places: store.places,
    products: store.products,
    services: store.services,
  });
});

// Admin: Approve or Reject Seller
app.patch('/api/admin/sellers/:id', (req, res) => {
  const { status } = req.body as { status: 'approved' | 'rejected' | 'pending' };
  const seller = store.sellers.find((s) => s.id === req.params.id);
  if (!seller) {
    res.status(404).json({ error: 'Seller not found' });
    return;
  }
  seller.status = status;
  res.json(seller);
});

// Admin: Add or Update Any Place / Seller Location
app.post('/api/admin/places', (req, res) => {
  const {
    id,
    name,
    category,
    city,
    address,
    phone,
    hoursLabel,
    is24Hours,
    lat,
    lng,
    sellerId,
  } = req.body;

  const cleanCity = (city || 'Manila').trim();
  const fallbackCoords = getCityCoordinates(cleanCity);
  const resolvedLat =
    lat !== undefined && !Number.isNaN(Number(lat)) && Number(lat) !== 0
      ? Number(lat)
      : fallbackCoords.lat;
  const resolvedLng =
    lng !== undefined && !Number.isNaN(Number(lng)) && Number(lng) !== 0
      ? Number(lng)
      : fallbackCoords.lng;
  const cleanHours = is24Hours
    ? 'Open 24 Hours'
    : (hoursLabel || '9:00 AM – 8:00 PM').trim();

  if (sellerId) {
    const linkedSeller = store.sellers.find((s) => s.id === sellerId);
    if (linkedSeller) {
      linkedSeller.city = cleanCity;
      if (category) linkedSeller.category = category;
      store.products.forEach((p) => {
        if (p.sellerId === linkedSeller.id) {
          p.city = cleanCity;
          p.lat = resolvedLat;
          p.lng = resolvedLng;
        }
      });
      store.services.forEach((s) => {
        if (s.sellerId === linkedSeller.id) {
          s.city = cleanCity;
        }
      });
    }
  }

  const existing = id
    ? store.places.find((p) => p.id === id)
    : sellerId
      ? store.places.find((p) => p.sellerId === sellerId)
      : undefined;

  if (existing) {
    existing.name = (name || existing.name).trim();
    existing.category = category || existing.category;
    existing.city = cleanCity;
    existing.address = (address || existing.address).trim();
    existing.phone = (phone || existing.phone).trim();
    existing.lat = resolvedLat;
    existing.lng = resolvedLng;
    existing.is24Hours = Boolean(is24Hours);
    existing.hoursLabel = cleanHours;
    if (sellerId) existing.sellerId = sellerId;
    res.json({ place: existing, places: store.places });
    return;
  }

  const newPlace = {
    id: `plc-${Date.now()}`,
    name: (name || 'New Pet Care Location').trim(),
    category: category || 'Pet Store',
    city: cleanCity,
    address: (address || `${cleanCity}, Philippines`).trim(),
    lat: resolvedLat,
    lng: resolvedLng,
    phone: (phone || '+63 917 000 0000').trim(),
    rating: 5.0,
    reviewCount: 0,
    isOpen: true,
    is24Hours: Boolean(is24Hours),
    hoursLabel: cleanHours,
    ...(sellerId ? { sellerId } : {}),
  };
  store.places.unshift(newPlace);
  res.status(201).json({ place: newPlace, places: store.places });
});

app.delete('/api/admin/places/:id', (req, res) => {
  const idx = store.places.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Location not found' });
    return;
  }
  const [removed] = store.places.splice(idx, 1);
  res.json({ deleted: removed.id });
});

// Admin: Edit Platform Commission Rates
app.patch('/api/admin/commissions', (req, res) => {
  const { products, services, adoption } = req.body as Partial<CommissionRates>;
  if (products !== undefined) {
    store.commissionRates.products = Math.min(35, Math.max(0, Number(products)));
  }
  if (services !== undefined) {
    store.commissionRates.services = Math.min(35, Math.max(0, Number(services)));
  }
  if (adoption !== undefined) {
    store.commissionRates.adoption = Math.min(10, Math.max(0, Number(adoption)));
  }
  res.json(store.commissionRates);
});

let cachedGeminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGeminiClient;
}

// Chuchay AI Pet Care Assistant (Gemini API — Server-Side Only)
app.post('/api/chuchay/chat', async (req, res) => {
  const { message, history } = req.body as {
    message?: string;
    history?: Array<{ role: 'user' | 'model'; text: string }>;
  };

  if (!message || !message.trim()) {
    res.status(400).json({ error: 'Please type a question for Chuchay.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Chuchay AI is not configured yet. Please check your Gemini API key in Settings > Secrets.',
    });
    return;
  }

  try {
    const sampleProducts = store.products
      .slice(0, 8)
      .map((p) => `${p.name} (₱${p.price}, ${p.category})`)
      .join('; ');
    const sampleServices = store.services
      .slice(0, 6)
      .map((s) => `${s.name} (${s.serviceType}, ₱${s.price})`)
      .join('; ');
    const samplePets = store.pets
      .filter((p) => p.status !== 'Adopted')
      .slice(0, 6)
      .map((p) => `${p.name} (${p.species}, ${p.breed}, ${p.city})`)
      .join('; ');
    const qcEmergencyVets = store.places
      .filter((pl) => pl.city === 'Quezon City' && pl.is24Hours)
      .slice(0, 4)
      .map((pl) => `${pl.name} (${pl.address})`)
      .join('; ');

    const systemInstruction = [
      'You are Chuchay, the friendly, warm Filipino pet-care AI concierge for "Adopt Me" (adoptme.ph), a Philippine pet marketplace, service booking hub, care locator, and 0%-commission pet adoption platform.',
      'Style & tone: Friendly, helpful, concise (2–5 short sentences or clean bullet points), warm Filipino pet-parent vibe ("Kamusta!", "Salamat!" sparingly where natural).',
      'Always answer accurately using Adopt Me platform details:',
      '- Shipping: Metro Manila 1–3 business days, Luzon 3–5 days, Visayas/Mindanao 4–7 days. Standard PH shipping ₱85, FREE on product orders ₱1,500+ or when picking up in-store. Service bookings (vet, grooming, boarding) are In-Clinic/Salon appointments with ₱0 shipping.',
      '- Payment methods: GCash, Maya, Credit/Debit Card, Cash on Delivery (or Pay at Clinic/Salon for services).',
      '- Map & GPS: If Wi-Fi GPS points to the wrong area, users can tap "Pin Where I Am" on the Pet Care Locator map, drag the "You are here" pin, or type their barangay/street in the Philippine address search bar.',
      '- Pet Adoption: 0% platform commission for Aspins and Puspins.',
      `- Live catalog highlights: Products: ${sampleProducts}. Services: ${sampleServices}. Adoptable pets: ${samplePets}.`,
      `- Featured 24/7 Quezon City vets: ${qcEmergencyVets || 'Multiple 24/7 veterinary clinics listed across Metro Manila and Quezon City on the Pet Care Locator map'}.`,
      'Safety: Never prescribe medications or diagnose illnesses. For urgent symptoms or emergencies, advise checking the 24/7 Vet Help button / Pet Care Locator map immediately.',
    ].join('\n');

    const contents = [
      ...(Array.isArray(history)
        ? history.slice(-8).map((turn) => ({
            role: turn.role === 'model' ? 'model' : 'user',
            parts: [{ text: String(turn.text || '').slice(0, 1000) }],
          }))
        : []),
      {
        role: 'user',
        parts: [{ text: message.trim().slice(0, 1000) }],
      },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'Chuchay could not generate a reply right now. Please try again.',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const errMessage =
      err instanceof Error ? err.message : 'Failed to contact Chuchay AI.';
    const status =
      errMessage.includes('PERMISSION_DENIED') || errMessage.includes('403')
        ? 403
        : errMessage.includes('RESOURCE_EXHAUSTED') || errMessage.includes('429')
          ? 429
          : errMessage.includes('API_KEY_INVALID') || errMessage.includes('400')
            ? 400
            : 500;
    const friendly =
      status === 403 || status === 400
        ? 'Gemini API key issue detected. Please check your API key in Settings > Secrets.'
        : status === 429
          ? 'Chuchay is a little busy right now (rate limit reached). Please try again in a moment.'
          : errMessage;

    res.status(status).json({ error: friendly });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Adopt Me server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
