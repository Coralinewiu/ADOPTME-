import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_COMMISSIONS,
  IMG,
  STARTER_PETS,
  STARTER_PLACES,
  STARTER_PRODUCTS,
  STARTER_REVIEWS,
  STARTER_SELLERS,
  STARTER_SERVICES,
} from '../data/starterCatalog';
import type {
  AdoptablePet,
  AdoptionApplication,
  CartItem,
  CommissionRates,
  FulfillmentType,
  LocatorCategory,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PayoutRequest,
  PhilippineCity,
  Place,
  Product,
  Review,
  SellerProfile,
  ServiceListing,
  User,
} from '../types';
import { getCityCoordinates } from '../utils/format';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const text = (val ?? fallback).trim();
  return text.slice(0, max);
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function checkIsAdmin(firebaseUser: FirebaseUser): Promise<boolean> {
  if (
    firebaseUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    firebaseUser.emailVerified
  ) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export async function loadOrCreateUserProfile(firebaseUser: FirebaseUser): Promise<{
  user: User;
  savedPlaceIds: string[];
  favoritePetIds: string[];
  isAdmin: boolean;
}> {
  const uid = firebaseUser.uid;
  const isAdmin = await checkIsAdmin(firebaseUser);
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  let profileSnap;
  let privateSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  try {
    privateSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, privatePath);
  }

  // Check if user owns any seller profile
  let ownedSellerId: string | undefined;
  try {
    const sellerQ = query(
      collection(db, 'sellers'),
      where('ownerUid', '==', uid),
      limit(1)
    );
    const sellerSnaps = await getDocs(sellerQ);
    if (!sellerSnaps.empty) {
      ownedSellerId = sellerSnaps.docs[0].id;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'sellers');
  }

  if (!profileSnap.exists()) {
    const defaultName = clampStr(
      firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pet Parent',
      80,
      'Pet Parent'
    );
    const initialRole = ownedSellerId ? 'seller' : 'customer';
    const batch = writeBatch(db);
    const userPayload: Record<string, unknown> = {
      uid,
      name: defaultName,
      city: 'Manila',
      role: initialRole,
      savedPlaceIds: [],
      favoritePetIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (ownedSellerId) {
      userPayload.sellerId = ownedSellerId;
    }

    batch.set(doc(db, 'users', uid), userPayload);
    batch.set(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email: clampStr(firebaseUser.email || `${uid}@adoptme.ph`, 120),
      phone: '',
      shippingAddress: '',
      postalCode: '',
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }

    return {
      user: {
        id: uid,
        name: defaultName,
        email: firebaseUser.email || '',
        role: isAdmin ? 'admin' : initialRole,
        city: 'Manila',
        sellerId: ownedSellerId,
      },
      savedPlaceIds: [],
      favoritePetIds: [],
      isAdmin,
    };
  }

  const pData = profileSnap.data();
  const privData = privateSnap.exists() ? privateSnap.data() : {};
  const storedRole = pData.role === 'seller' || ownedSellerId ? 'seller' : 'customer';
  const resolvedRole = isAdmin ? 'admin' : storedRole;

  return {
    user: {
      id: uid,
      name: String(pData.name || firebaseUser.displayName || 'Pet Parent'),
      email: String(privData.email || firebaseUser.email || ''),
      role: resolvedRole,
      city: String(pData.city || 'Manila'),
      sellerId: ownedSellerId || (pData.sellerId ? String(pData.sellerId) : undefined),
      phone: privData.phone ? String(privData.phone) : undefined,
      shippingAddress: privData.shippingAddress ? String(privData.shippingAddress) : undefined,
      postalCode: privData.postalCode ? String(privData.postalCode) : undefined,
    },
    savedPlaceIds: Array.isArray(pData.savedPlaceIds) ? pData.savedPlaceIds : [],
    favoritePetIds: Array.isArray(pData.favoritePetIds) ? pData.favoritePetIds : [],
    isAdmin,
  };
}

export async function updateUserAccountDetails(
  uid: string,
  updates: {
    name: string;
    city: string;
    phone?: string;
    shippingAddress?: string;
    postalCode?: string;
    email: string;
  }
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    name: clampStr(updates.name, 80, 'Pet Parent'),
    city: clampStr(updates.city, 60, 'Manila'),
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, 'users', uid, 'private', 'info'),
    {
      uid,
      email: clampStr(updates.email, 120),
      phone: clampStr(updates.phone, 30, ''),
      shippingAddress: clampStr(updates.shippingAddress, 200, ''),
      postalCode: clampStr(updates.postalCode, 15, ''),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function saveUserFavoritesInFirestore(
  uid: string,
  savedPlaceIds: string[],
  favoritePetIds: string[]
): Promise<void> {
  const safePlaces = savedPlaceIds.filter((id) => /^[a-zA-Z0-9_-]+$/.test(id)).slice(0, 50);
  const safePets = favoritePetIds.filter((id) => /^[a-zA-Z0-9_-]+$/.test(id)).slice(0, 50);
  try {
    await updateDoc(doc(db, 'users', uid), {
      savedPlaceIds: safePlaces,
      favoritePetIds: safePets,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function registerSellerInFirestore(
  uid: string,
  ownerName: string,
  businessName: string,
  category: LocatorCategory,
  city: PhilippineCity
): Promise<SellerProfile> {
  const sellerId = `sel-${Date.now()}`;
  const joinedAt = new Date().toISOString().slice(0, 10);
  const sellerDoc: SellerProfile = {
    id: sellerId,
    ownerUid: uid,
    businessName: clampStr(businessName, 100, `${ownerName}'s Pet Shop`),
    ownerName: clampStr(ownerName, 80, 'Pet Seller'),
    category,
    city: clampStr(city, 60, 'Manila'),
    status: 'pending',
    rating: 5.0,
    joinedAt,
    availableBalance: 0,
    totalWithdrawn: 0,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'sellers', sellerId), {
    ...sellerDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    role: 'seller',
    sellerId,
    name: clampStr(ownerName, 80, 'Pet Seller'),
    city: clampStr(city, 60, 'Manila'),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sellers/${sellerId}`);
  }

  return sellerDoc;
}

function mergeWithStarter<T extends { id: string }>(
  live: T[],
  starter: T[],
  isSeeded: boolean
): T[] {
  if (isSeeded) return live;
  const map = new Map<string, T>();
  starter.forEach((item) => map.set(item.id, item));
  live.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

export async function fetchStorefrontFromFirestore(
  uid: string | null,
  isAdmin: boolean
): Promise<{
  products: Product[];
  services: ServiceListing[];
  places: Place[];
  pets: AdoptablePet[];
  reviews: Review[];
  sellers: SellerProfile[];
  commissionRates: CommissionRates;
  isSeeded: boolean;
}> {
  let isSeeded = false;
  let commissionRates: CommissionRates = { ...DEFAULT_COMMISSIONS };

  try {
    const cfgSnap = await getDoc(doc(db, 'config', 'platform'));
    if (cfgSnap.exists()) {
      const d = cfgSnap.data();
      isSeeded = Boolean(d.seeded);
      commissionRates = {
        products: Number(d.products ?? DEFAULT_COMMISSIONS.products),
        services: Number(d.services ?? DEFAULT_COMMISSIONS.services),
        adoption: Number(d.adoption ?? DEFAULT_COMMISSIONS.adoption),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'config/platform');
  }

  // Sellers
  let liveSellers: SellerProfile[] = [];
  try {
    const sellersQ = isAdmin
      ? query(collection(db, 'sellers'), limit(50))
      : query(collection(db, 'sellers'), where('status', '==', 'approved'), limit(50));
    const snaps = await getDocs(sellersQ);
    liveSellers = snaps.docs.map((s) => s.data() as SellerProfile);

    if (uid && !isAdmin) {
      const ownQ = query(
        collection(db, 'sellers'),
        where('ownerUid', '==', uid),
        limit(5)
      );
      const ownSnaps = await getDocs(ownQ);
      const existingIds = new Set(liveSellers.map((s) => s.id));
      ownSnaps.docs.forEach((s) => {
        if (!existingIds.has(s.id)) liveSellers.push(s.data() as SellerProfile);
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'sellers');
  }

  // Products
  let liveProducts: Product[] = [];
  try {
    const prodQ = isAdmin
      ? query(collection(db, 'products'), limit(50))
      : query(collection(db, 'products'), where('sellerStatus', '==', 'approved'), limit(50));
    const snaps = await getDocs(prodQ);
    liveProducts = snaps.docs.map((d) => d.data() as Product);

    if (uid && !isAdmin) {
      const ownQ = query(
        collection(db, 'products'),
        where('sellerOwnerUid', '==', uid),
        limit(50)
      );
      const ownSnaps = await getDocs(ownQ);
      const ids = new Set(liveProducts.map((p) => p.id));
      ownSnaps.docs.forEach((d) => {
        if (!ids.has(d.id)) liveProducts.push(d.data() as Product);
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }

  // Services
  let liveServices: ServiceListing[] = [];
  try {
    const srvQ = isAdmin
      ? query(collection(db, 'services'), limit(50))
      : query(collection(db, 'services'), where('sellerStatus', '==', 'approved'), limit(50));
    const snaps = await getDocs(srvQ);
    liveServices = snaps.docs.map((d) => d.data() as ServiceListing);

    if (uid && !isAdmin) {
      const ownQ = query(
        collection(db, 'services'),
        where('sellerOwnerUid', '==', uid),
        limit(50)
      );
      const ownSnaps = await getDocs(ownQ);
      const ids = new Set(liveServices.map((s) => s.id));
      ownSnaps.docs.forEach((d) => {
        if (!ids.has(d.id)) liveServices.push(d.data() as ServiceListing);
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'services');
  }

  // Places
  let livePlaces: Place[] = [];
  try {
    const plcQ = isAdmin
      ? query(collection(db, 'places'), limit(50))
      : query(collection(db, 'places'), where('sellerStatus', '==', 'approved'), limit(50));
    const snaps = await getDocs(plcQ);
    livePlaces = snaps.docs.map((d) => d.data() as Place);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'places');
  }

  // Pets
  let livePets: AdoptablePet[] = [];
  try {
    const petQ = query(
      collection(db, 'pets'),
      where('status', 'in', ['Available', 'Application Pending', 'Adopted']),
      limit(50)
    );
    const snaps = await getDocs(petQ);
    livePets = snaps.docs.map((d) => d.data() as AdoptablePet);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'pets');
  }

  // Reviews
  let liveReviews: Review[] = [];
  try {
    const revQ = query(
      collection(db, 'reviews'),
      where('verifiedPurchase', '==', true),
      limit(50)
    );
    const snaps = await getDocs(revQ);
    liveReviews = snaps.docs.map((d) => d.data() as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }

  return {
    sellers: mergeWithStarter(liveSellers, STARTER_SELLERS, isSeeded),
    products: mergeWithStarter(liveProducts, STARTER_PRODUCTS, isSeeded),
    services: mergeWithStarter(liveServices, STARTER_SERVICES, isSeeded),
    places: mergeWithStarter(livePlaces, STARTER_PLACES, isSeeded),
    pets: mergeWithStarter(livePets, STARTER_PETS, isSeeded),
    reviews: mergeWithStarter(liveReviews, STARTER_REVIEWS, isSeeded),
    commissionRates,
    isSeeded,
  };
}

export async function seedStarterCatalogAsAdmin(): Promise<void> {
  const cfgRef = doc(db, 'config', 'platform');
  try {
    const existingCfg = await getDoc(cfgRef);
    if (existingCfg.exists() && existingCfg.data()?.seeded) {
      return;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'config/platform');
  }

  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  STARTER_SELLERS.forEach((s) => {
    ops.push((b) =>
      b.set(doc(db, 'sellers', s.id), {
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  STARTER_PRODUCTS.forEach((p) => {
    ops.push((b) =>
      b.set(doc(db, 'products', p.id), {
        ...p,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  STARTER_SERVICES.forEach((sv) => {
    ops.push((b) =>
      b.set(doc(db, 'services', sv.id), {
        ...sv,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  STARTER_PLACES.forEach((pl) => {
    ops.push((b) => {
      const payload: Record<string, unknown> = {
        ...pl,
        sellerStatus: pl.sellerStatus || 'approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (!pl.sellerId) delete payload.sellerId;
      b.set(doc(db, 'places', pl.id), payload);
    });
  });

  STARTER_PETS.forEach((pet) => {
    ops.push((b) =>
      b.set(doc(db, 'pets', pet.id), {
        ...pet,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  STARTER_REVIEWS.forEach((rev) => {
    ops.push((b) => {
      const payload: Record<string, unknown> = {
        ...rev,
        customerUid: rev.customerUid || 'seed-cust',
        createdAtTs: serverTimestamp(),
      };
      if (!rev.orderId) delete payload.orderId;
      b.set(doc(db, 'reviews', rev.id), payload);
    });
  });

  ops.push((b) =>
    b.set(cfgRef, {
      ...DEFAULT_COMMISSIONS,
      seeded: true,
      updatedAt: serverTimestamp(),
    })
  );

  // Commit in chunks of <= 10 docs per batch
  for (let i = 0; i < ops.length; i += 10) {
    const batch = writeBatch(db);
    ops.slice(i, i + 10).forEach((fn) => fn(batch));
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'starter-seed');
    }
  }
}

export function subscribeOrdersForUser(
  uid: string,
  isAdmin: boolean,
  isSeller: boolean,
  onOrders: (orders: Order[]) => void
): Unsubscribe {
  const mergeAndHydrate = async (docsList: Array<{ id: string; data: Record<string, unknown> }>) => {
    const hydrated: Order[] = await Promise.all(
      docsList.map(async ({ id, data }) => {
        let shippingAddress = '';
        let customerPhone = '';
        let postalCode = '';
        if (isAdmin || data.customerUid === uid) {
          try {
            const shipSnap = await getDoc(doc(db, 'orders', id, 'shipping', 'details'));
            if (shipSnap.exists()) {
              const s = shipSnap.data();
              shippingAddress = String(s.shippingAddress || '');
              customerPhone = String(s.customerPhone || '');
              postalCode = String(s.postalCode || '');
            }
          } catch {
            // Seller viewing cross-customer order won't read PII shipping subcollection
          }
        }
        return {
          id,
          orderNumber: String(data.orderNumber || ''),
          customerId: String(data.customerUid || ''),
          customerUid: String(data.customerUid || ''),
          customerName: String(data.customerName || ''),
          customerPhone,
          fulfillmentType: (data.fulfillmentType as FulfillmentType) || 'delivery',
          shippingAddress,
          city: String(data.city || ''),
          postalCode,
          paymentMethod: (data.paymentMethod as PaymentMethod) || 'GCash',
          paymentReference: String(data.paymentReference || ''),
          paymentGateway: (data.paymentGateway as 'PayMongo' | 'Xendit' | 'COD') || 'PayMongo',
          shippingFee: Number(data.shippingFee || 0),
          subtotal: Number(data.subtotal || 0),
          totalPaid: Number(data.totalPaid || 0),
          totalCommission: Number(data.totalCommission || 0),
          totalSellerPayout: Number(data.totalSellerPayout || 0),
          sellerOwnerUids: Array.isArray(data.sellerOwnerUids) ? data.sellerOwnerUids : [],
          status: (data.status as OrderStatus) || 'Placed',
          items: Array.isArray(data.items) ? (data.items as OrderItem[]) : [],
          createdAt: tsToIso(data.createdAt),
          hasReviewed: Boolean(data.hasReviewed),
        };
      })
    );

    hydrated.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    onOrders(hydrated);
  };

  if (isAdmin) {
    const q = query(collection(db, 'orders'), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        void mergeAndHydrate(snap.docs.map((d) => ({ id: d.id, data: d.data() })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );
  }

  let customerDocs: Array<{ id: string; data: Record<string, unknown> }> = [];
  let sellerDocs: Array<{ id: string; data: Record<string, unknown> }> = [];

  const emitCombined = () => {
    const map = new Map<string, { id: string; data: Record<string, unknown> }>();
    customerDocs.forEach((d) => map.set(d.id, d));
    sellerDocs.forEach((d) => map.set(d.id, d));
    void mergeAndHydrate(Array.from(map.values()));
  };

  const custQ = query(
    collection(db, 'orders'),
    where('customerUid', '==', uid),
    limit(50)
  );
  const unsubCust = onSnapshot(
    custQ,
    (snap) => {
      customerDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
      emitCombined();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
  );

  let unsubSeller: Unsubscribe | null = null;
  if (isSeller) {
    const selQ = query(
      collection(db, 'orders'),
      where('sellerOwnerUids', 'array-contains', uid),
      limit(50)
    );
    unsubSeller = onSnapshot(
      selQ,
      (snap) => {
        sellerDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
        emitCombined();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );
  }

  return () => {
    unsubCust();
    if (unsubSeller) unsubSeller();
  };
}

export async function fetchPayoutsForUser(
  uid: string | null,
  isAdmin: boolean
): Promise<PayoutRequest[]> {
  if (!uid) return [];
  try {
    const q = isAdmin
      ? query(collection(db, 'payouts'), limit(50))
      : query(collection(db, 'payouts'), where('sellerOwnerUid', '==', uid), limit(50));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.data() as PayoutRequest);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payouts');
  }
}

export async function createProductInFirestore(
  uid: string,
  seller: SellerProfile,
  payload: Partial<Product>
): Promise<Product> {
  if (seller.status === 'rejected') {
    throw new Error('Your business account was rejected and cannot publish listings.');
  }
  const id = `prod-${Date.now()}`;
  const coords = getCityCoordinates(seller.city);
  const prod: Product = {
    id,
    sellerId: seller.id,
    sellerOwnerUid: seller.ownerUid || uid,
    sellerStatus: seller.status,
    sellerName: clampStr(seller.businessName, 100),
    name: clampStr(payload.name, 140, 'New Pet Item'),
    category: payload.category || 'Cat food',
    price: Math.max(1, Number(payload.price) || 250),
    stock: Math.max(0, Number(payload.stock) || 10),
    rating: 5.0,
    reviewCount: 0,
    city: clampStr(seller.city, 60, 'Manila'),
    lat: coords.lat,
    lng: coords.lng,
    image: clampStr(payload.image, 150000, IMG.catFood),
    description: clampStr(payload.description, 800, 'Quality pet supply listed on Adopt Me Philippines.'),
    kind: 'product',
  };

  try {
    await setDoc(doc(db, 'products', id), {
      ...prod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
  }
  return prod;
}

export async function updateProductInFirestore(
  productId: string,
  payload: Partial<Product>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'products', productId), {
      name: clampStr(payload.name, 140, 'Pet Item'),
      category: payload.category || 'Cat food',
      price: Math.max(1, Number(payload.price) || 250),
      stock: Math.max(0, Number(payload.stock) || 0),
      image: clampStr(payload.image, 150000, IMG.catFood),
      description: clampStr(payload.description, 800, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function deleteProductInFirestore(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}

export async function createServiceInFirestore(
  uid: string,
  seller: SellerProfile,
  payload: Partial<ServiceListing>
): Promise<ServiceListing> {
  if (seller.status === 'rejected') {
    throw new Error('Your business account was rejected and cannot publish services.');
  }
  const id = `srv-${Date.now()}`;
  const service: ServiceListing = {
    id,
    sellerId: seller.id,
    sellerOwnerUid: seller.ownerUid || uid,
    sellerStatus: seller.status,
    sellerName: clampStr(seller.businessName, 100),
    name: clampStr(payload.name, 140, 'Pet Care Service'),
    serviceType: payload.serviceType || 'Grooming',
    price: Math.max(1, Number(payload.price) || 650),
    durationLabel: clampStr(payload.durationLabel, 40, '60 mins'),
    rating: 5.0,
    city: clampStr(seller.city, 60, 'Manila'),
    image: clampStr(payload.image, 150000, IMG.lavenderGrooming),
    description: clampStr(payload.description, 800, 'Trusted local pet service booking.'),
    kind: 'service',
  };

  try {
    await setDoc(doc(db, 'services', id), {
      ...service,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `services/${id}`);
  }
  return service;
}

export async function deleteServiceInFirestore(serviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `services/${serviceId}`);
  }
}

export async function placeOrderInFirestore(
  user: User,
  params: {
    customerName: string;
    customerPhone: string;
    fulfillmentType: FulfillmentType;
    shippingAddress: string;
    city: string;
    postalCode: string;
    paymentMethod: PaymentMethod;
    paymentReference: string;
    paymentGateway: 'PayMongo' | 'Xendit' | 'COD';
    items: CartItem[];
  },
  commissionRates: CommissionRates,
  sellers: SellerProfile[],
  products: Product[]
): Promise<Order> {
  if (!params.items.length) {
    throw new Error('Order must contain at least one item.');
  }

  const sellerMap = new Map(sellers.map((s) => [s.id, s]));
  const hasUnavailable = params.items.some((item) => {
    const sel = sellerMap.get(item.sellerId);
    return !sel || sel.status !== 'approved';
  });
  if (hasUnavailable) {
    throw new Error('One or more items belong to an inactive or rejected seller.');
  }

  let subtotal = 0;
  let totalCommission = 0;
  let totalSellerPayout = 0;
  const sellerOwnerSet = new Set<string>();

  const calculatedItems: OrderItem[] = params.items.map((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unitPrice = Number(item.unitPrice) || 0;
    const itemTotal = unitPrice * qty;
    const rate =
      item.kind === 'service' ? commissionRates.services : commissionRates.products;
    const platformCommission = Math.round((itemTotal * rate) / 100);
    const sellerPayout = itemTotal - platformCommission;

    subtotal += itemTotal;
    totalCommission += platformCommission;
    totalSellerPayout += sellerPayout;

    const seller = sellerMap.get(item.sellerId);
    const ownerUid = sanitizeId(seller?.ownerUid || item.sellerId);
    sellerOwnerSet.add(ownerUid);

    const outItem: OrderItem = {
      itemId: item.productOrServiceId,
      kind: item.kind,
      name: item.name,
      categoryLabel: item.categoryLabel,
      sellerId: item.sellerId,
      sellerOwnerUid: ownerUid,
      sellerName: item.sellerName,
      unitPrice,
      quantity: qty,
      itemTotal,
      commissionRate: rate,
      platformCommission,
      sellerPayout,
      image: item.image,
    };
    if (item.bookingDate) outItem.bookingDate = item.bookingDate;
    if (item.bookingTime) outItem.bookingTime = item.bookingTime;
    if (item.petNotes) outItem.petNotes = item.petNotes;
    return outItem;
  });

  const hasProduct = calculatedItems.some((i) => i.kind === 'product');
  const shippingFee =
    params.fulfillmentType === 'pickup' || !hasProduct || subtotal >= 1500 ? 0 : 85;
  const totalPaid = subtotal + shippingFee;

  const orderId = `ord-${Date.now()}`;
  const orderNumber = `AM-PH-${Math.floor(1050 + Math.random() * 8900)}`;
  const sellerOwnerUids = Array.from(sellerOwnerSet).slice(0, 10);

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', orderId), {
    id: orderId,
    orderNumber,
    customerUid: user.id,
    customerName: clampStr(params.customerName, 80, user.name),
    fulfillmentType: params.fulfillmentType,
    city: clampStr(params.city, 60, user.city || 'Manila'),
    paymentMethod: params.paymentMethod,
    paymentReference: clampStr(params.paymentReference, 80, `REF-${Date.now()}`),
    paymentGateway: params.paymentGateway,
    shippingFee,
    subtotal,
    totalPaid,
    totalCommission,
    totalSellerPayout,
    status: 'Placed',
    sellerOwnerUids,
    items: calculatedItems.slice(0, 20),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    hasReviewed: false,
  });

  batch.set(doc(db, 'orders', orderId, 'shipping', 'details'), {
    customerUid: user.id,
    customerPhone: clampStr(params.customerPhone, 30, '+63 917 000 0000'),
    shippingAddress: clampStr(params.shippingAddress, 200, 'Philippines'),
    postalCode: clampStr(params.postalCode, 15, '1000'),
    createdAt: serverTimestamp(),
  });

  // Decrement stock in Firestore for live product docs
  const productMap = new Map(products.map((p) => [p.id, p]));
  for (const item of calculatedItems) {
    if (item.kind === 'product') {
      const prodRef = doc(db, 'products', item.itemId);
      const snap = await getDoc(prodRef).catch(() => null);
      if (snap && snap.exists()) {
        const currentStock = Number(snap.data().stock ?? productMap.get(item.itemId)?.stock ?? 0);
        const nextStock = Math.max(0, currentStock - item.quantity);
        if (nextStock < currentStock) {
          batch.update(prodRef, {
            stock: nextStock,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
  }

  return {
    id: orderId,
    orderNumber,
    customerId: user.id,
    customerUid: user.id,
    customerName: clampStr(params.customerName, 80, user.name),
    customerPhone: params.customerPhone,
    fulfillmentType: params.fulfillmentType,
    shippingAddress: params.shippingAddress,
    city: params.city,
    postalCode: params.postalCode,
    paymentMethod: params.paymentMethod,
    paymentReference: params.paymentReference,
    paymentGateway: params.paymentGateway,
    shippingFee,
    subtotal,
    totalPaid,
    totalCommission,
    totalSellerPayout,
    sellerOwnerUids,
    status: 'Placed',
    items: calculatedItems,
    createdAt: new Date().toISOString(),
    hasReviewed: false,
  };
}

export async function advanceOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function submitReviewInFirestore(
  user: User,
  payload: {
    targetId: string;
    targetName: string;
    targetType: 'product' | 'service' | 'place';
    orderId?: string;
    rating: number;
    comment: string;
  }
): Promise<void> {
  const reviewId = `rev-${Date.now()}`;
  const rating = Math.min(5, Math.max(1, Number(payload.rating) || 5));
  const batch = writeBatch(db);

  const reviewDoc: Record<string, unknown> = {
    id: reviewId,
    targetId: sanitizeId(payload.targetId),
    targetName: clampStr(payload.targetName, 140),
    targetType: payload.targetType,
    customerUid: user.id,
    customerName: clampStr(user.name, 80, 'Verified Pet Parent'),
    rating,
    comment: clampStr(payload.comment, 600, 'Great experience!'),
    createdAt: new Date().toISOString().slice(0, 10),
    createdAtTs: serverTimestamp(),
    verifiedPurchase: true,
  };
  if (payload.orderId) {
    reviewDoc.orderId = sanitizeId(payload.orderId);
  }
  batch.set(doc(db, 'reviews', reviewId), reviewDoc);

  if (payload.orderId) {
    batch.update(doc(db, 'orders', payload.orderId), {
      hasReviewed: true,
      updatedAt: serverTimestamp(),
    });
  }

  if (payload.targetType === 'product' || payload.targetType === 'place') {
    const colName = payload.targetType === 'product' ? 'products' : 'places';
    const targetRef = doc(db, colName, payload.targetId);
    const snap = await getDoc(targetRef).catch(() => null);
    if (snap && snap.exists()) {
      const data = snap.data();
      const count = Number(data.reviewCount || 0);
      const oldRating = Number(data.rating || 5);
      const newCount = count + 1;
      const newRating = Math.round(((oldRating * count + rating) / newCount) * 10) / 10;
      batch.update(targetRef, {
        rating: newRating,
        reviewCount: newCount,
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function submitAdoptionInFirestore(
  user: User,
  payload: {
    petId: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    city: PhilippineCity;
    homeType: string;
    notes: string;
  },
  pets: AdoptablePet[]
): Promise<void> {
  const pet = pets.find((p) => p.id === payload.petId);
  if (!pet) throw new Error('Pet not found.');

  const petRef = doc(db, 'pets', pet.id);
  const petSnap = await getDoc(petRef).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `pets/${pet.id}`)
  );
  if (!petSnap.exists()) {
    throw new Error(
      'Starter pets must be synced by the Admin in the Admin Console before submitting live adoption applications.'
    );
  }

  const appId = `adopt-${Date.now()}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'adoptionApplications', appId), {
    id: appId,
    petId: pet.id,
    petName: clampStr(pet.name, 60),
    applicantUid: user.id,
    applicantName: clampStr(payload.applicantName, 80, user.name),
    applicantEmail: clampStr(payload.applicantEmail, 120, user.email),
    applicantPhone: clampStr(payload.applicantPhone, 30, '+63 917 000 0000'),
    city: clampStr(payload.city, 60, pet.city),
    homeType: clampStr(payload.homeType, 60, 'House / Condo'),
    notes: clampStr(payload.notes, 800, 'Looking forward to meeting them!'),
    shelterFee: Number(pet.adoptionFee || 0),
    platformCommission: 0,
    submittedAt: new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
  });

  if (petSnap.data().status === 'Available') {
    batch.update(petRef, {
      status: 'Application Pending',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `adoptionApplications/${appId}`);
  }
}

export async function requestPayoutInFirestore(
  uid: string,
  seller: SellerProfile,
  amount: number
): Promise<void> {
  if (amount <= 0) {
    throw new Error('No available balance to withdraw.');
  }
  const sellerSnap = await getDoc(doc(db, 'sellers', seller.id)).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `sellers/${seller.id}`)
  );
  if (!sellerSnap.exists()) {
    throw new Error('Seller profile must exist in Firestore before requesting a payout.');
  }

  const payoutId = `pay-${Date.now()}`;
  try {
    await setDoc(doc(db, 'payouts', payoutId), {
      id: payoutId,
      sellerId: seller.id,
      sellerOwnerUid: seller.ownerUid || uid,
      sellerName: clampStr(seller.businessName, 100),
      amount,
      status: 'Processing',
      requestedAt: new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payouts/${payoutId}`);
  }
}

export async function updateSellerStatusInFirestore(
  seller: SellerProfile,
  status: 'approved' | 'rejected',
  products: Product[],
  services: ServiceListing[],
  places: Place[]
): Promise<void> {
  const sellerRef = doc(db, 'sellers', seller.id);
  const sellerSnap = await getDoc(sellerRef).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `sellers/${seller.id}`)
  );

  const batch = writeBatch(db);
  if (sellerSnap.exists()) {
    batch.update(sellerRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(sellerRef, {
      ...seller,
      ownerUid: seller.ownerUid || 'seed-owner',
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const prod of products.filter((p) => p.sellerId === seller.id)) {
    const ref = doc(db, 'products', prod.id);
    const snap = await getDoc(ref).catch(() => null);
    if (snap && snap.exists()) {
      batch.update(ref, { sellerStatus: status, updatedAt: serverTimestamp() });
    }
  }

  for (const srv of services.filter((s) => s.sellerId === seller.id)) {
    const ref = doc(db, 'services', srv.id);
    const snap = await getDoc(ref).catch(() => null);
    if (snap && snap.exists()) {
      batch.update(ref, { sellerStatus: status, updatedAt: serverTimestamp() });
    }
  }

  for (const plc of places.filter((pl) => pl.sellerId === seller.id)) {
    const ref = doc(db, 'places', plc.id);
    const snap = await getDoc(ref).catch(() => null);
    if (snap && snap.exists()) {
      batch.update(ref, { sellerStatus: status, updatedAt: serverTimestamp() });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sellers/${seller.id}`);
  }
}

export async function saveCommissionRatesInFirestore(
  rates: CommissionRates,
  isSeeded: boolean
): Promise<void> {
  try {
    await setDoc(doc(db, 'config', 'platform'), {
      products: Math.min(35, Math.max(0, Number(rates.products))),
      services: Math.min(35, Math.max(0, Number(rates.services))),
      adoption: Math.min(10, Math.max(0, Number(rates.adoption))),
      seeded: isSeeded,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'config/platform');
  }
}

export async function updateSellerLocationInFirestore(
  seller: SellerProfile,
  payload: {
    category: LocatorCategory;
    city: string;
    address: string;
    phone: string;
    hoursLabel: string;
    is24Hours: boolean;
    lat: number;
    lng: number;
  },
  products: Product[],
  services: ServiceListing[],
  places: Place[]
): Promise<void> {
  if (seller.status === 'rejected') {
    throw new Error('Rejected business accounts cannot publish map locations.');
  }

  const cleanCity = clampStr(payload.city, 60, seller.city || 'Manila');
  const fallbackCoords = getCityCoordinates(cleanCity);
  const lat = Number.isFinite(Number(payload.lat)) ? Number(payload.lat) : fallbackCoords.lat;
  const lng = Number.isFinite(Number(payload.lng)) ? Number(payload.lng) : fallbackCoords.lng;

  const sellerRef = doc(db, 'sellers', seller.id);
  const sellerSnap = await getDoc(sellerRef).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `sellers/${seller.id}`)
  );
  if (!sellerSnap.exists()) {
    throw new Error('Please sync starter catalog or register your seller profile in Firestore first.');
  }

  const batch = writeBatch(db);
  batch.update(sellerRef, {
    city: cleanCity,
    category: payload.category,
    updatedAt: serverTimestamp(),
  });

  for (const prod of products.filter((p) => p.sellerId === seller.id)) {
    const ref = doc(db, 'products', prod.id);
    const snap = await getDoc(ref).catch(() => null);
    if (snap && snap.exists()) {
      batch.update(ref, {
        city: cleanCity,
        lat,
        lng,
        updatedAt: serverTimestamp(),
      });
    }
  }

  for (const srv of services.filter((s) => s.sellerId === seller.id)) {
    const ref = doc(db, 'services', srv.id);
    const snap = await getDoc(ref).catch(() => null);
    if (snap && snap.exists()) {
      batch.update(ref, {
        city: cleanCity,
        updatedAt: serverTimestamp(),
      });
    }
  }

  const existingPlace = places.find((pl) => pl.sellerId === seller.id);
  const placeId = existingPlace ? existingPlace.id : `plc-${seller.id}`;
  const placeRef = doc(db, 'places', placeId);
  const placeSnap = await getDoc(placeRef).catch(() => null);

  if (placeSnap && placeSnap.exists()) {
    batch.update(placeRef, {
      category: payload.category,
      city: cleanCity,
      address: clampStr(payload.address, 200, `${cleanCity}, Philippines`),
      phone: clampStr(payload.phone, 30, '+63 917 800 1234'),
      hoursLabel: payload.is24Hours
        ? 'Open 24 Hours'
        : clampStr(payload.hoursLabel, 60, '9:00 AM – 8:00 PM'),
      is24Hours: Boolean(payload.is24Hours),
      lat,
      lng,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(placeRef, {
      id: placeId,
      name: clampStr(seller.businessName, 140),
      category: payload.category,
      city: cleanCity,
      address: clampStr(payload.address, 200, `${cleanCity}, Philippines`),
      lat,
      lng,
      phone: clampStr(payload.phone, 30, '+63 917 800 1234'),
      rating: seller.rating || 5.0,
      reviewCount: existingPlace?.reviewCount ?? 0,
      isOpen: true,
      is24Hours: Boolean(payload.is24Hours),
      hoursLabel: payload.is24Hours
        ? 'Open 24 Hours'
        : clampStr(payload.hoursLabel, 60, '9:00 AM – 8:00 PM'),
      sellerId: seller.id,
      sellerStatus: seller.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `places/${placeId}`);
  }
}

export async function savePlaceInFirestore(
  payload: {
    id?: string;
    name: string;
    category: LocatorCategory;
    city: string;
    address: string;
    phone: string;
    hoursLabel: string;
    is24Hours: boolean;
    lat: number;
    lng: number;
    sellerId?: string;
  },
  sellers: SellerProfile[],
  places: Place[]
): Promise<void> {
  const cleanCity = clampStr(payload.city, 60, 'Manila');
  const fallbackCoords = getCityCoordinates(cleanCity);
  const lat = Number.isFinite(Number(payload.lat)) ? Number(payload.lat) : fallbackCoords.lat;
  const lng = Number.isFinite(Number(payload.lng)) ? Number(payload.lng) : fallbackCoords.lng;
  const placeId = payload.id ? sanitizeId(payload.id) : `plc-${Date.now()}`;
  const linkedSeller = payload.sellerId
    ? sellers.find((s) => s.id === payload.sellerId)
    : undefined;
  const existing = places.find((p) => p.id === placeId);
  const placeRef = doc(db, 'places', placeId);
  const placeSnap = await getDoc(placeRef).catch(() => null);

  const batch = writeBatch(db);
  if (placeSnap && placeSnap.exists()) {
    const updatePayload: Record<string, unknown> = {
      name: clampStr(payload.name, 140, 'Pet Care Center'),
      category: payload.category,
      city: cleanCity,
      address: clampStr(payload.address, 200, `${cleanCity}, Philippines`),
      lat,
      lng,
      phone: clampStr(payload.phone, 30, '+63 917 800 1234'),
      is24Hours: Boolean(payload.is24Hours),
      hoursLabel: payload.is24Hours
        ? 'Open 24 Hours'
        : clampStr(payload.hoursLabel, 60, '9:00 AM – 8:00 PM'),
      sellerStatus: linkedSeller?.status || existing?.sellerStatus || 'approved',
      updatedAt: serverTimestamp(),
    };
    if (payload.sellerId) {
      updatePayload.sellerId = sanitizeId(payload.sellerId);
    }
    batch.update(placeRef, updatePayload);
  } else {
    const createPayload: Record<string, unknown> = {
      id: placeId,
      name: clampStr(payload.name, 140, 'Pet Care Center'),
      category: payload.category,
      city: cleanCity,
      address: clampStr(payload.address, 200, `${cleanCity}, Philippines`),
      lat,
      lng,
      phone: clampStr(payload.phone, 30, '+63 917 800 1234'),
      rating: existing?.rating ?? 5.0,
      reviewCount: existing?.reviewCount ?? 0,
      isOpen: existing?.isOpen ?? true,
      is24Hours: Boolean(payload.is24Hours),
      hoursLabel: payload.is24Hours
        ? 'Open 24 Hours'
        : clampStr(payload.hoursLabel, 60, '9:00 AM – 8:00 PM'),
      sellerStatus: linkedSeller?.status || existing?.sellerStatus || 'approved',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.sellerId) {
      createPayload.sellerId = sanitizeId(payload.sellerId);
    }
    batch.set(placeRef, createPayload);
  }

  if (payload.sellerId) {
    const sellerRef = doc(db, 'sellers', payload.sellerId);
    const sellerSnap = await getDoc(sellerRef).catch(() => null);
    if (sellerSnap && sellerSnap.exists()) {
      batch.update(sellerRef, {
        city: cleanCity,
        category: payload.category,
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `places/${placeId}`);
  }
}

export async function deletePlaceInFirestore(placeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'places', placeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `places/${placeId}`);
  }
}

