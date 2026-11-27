import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createInitialStore, IMG, type AppStore } from './server/store';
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

app.use(express.json());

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
    lat: 14.5995,
    lng: 120.9842,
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

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Order must contain at least one item' });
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
    customerId: customerId || 'cust-demo',
    customerName: customerName || 'Sofia Reyes',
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
  const { sellerId } = req.body;
  const seller = store.sellers.find((s) => s.id === sellerId);
  if (!seller) {
    res.status(404).json({ error: 'Seller not found' });
    return;
  }
  if (seller.availableBalance <= 0) {
    res.status(400).json({ error: 'No available balance to withdraw' });
    return;
  }

  const amount = seller.availableBalance;
  seller.availableBalance = 0;
  seller.totalWithdrawn += amount;

  const payout: PayoutRequest = {
    id: `pay-${Date.now()}`,
    sellerId: seller.id,
    sellerName: seller.businessName,
    amount,
    status: 'Processing',
    requestedAt: new Date().toISOString().slice(0, 10),
  };
  store.payouts.unshift(payout);

  res.status(201).json({ payout, seller, payouts: store.payouts });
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
