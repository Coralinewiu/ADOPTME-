export type UserRole = 'customer' | 'seller' | 'admin';

export type ProductCategory =
  | 'Cat food'
  | 'Dog food'
  | 'Treats'
  | 'Litter'
  | 'Toys'
  | 'Collars and leashes'
  | 'Clothes'
  | 'Beds'
  | 'Grooming'
  | 'Health and vitamins';

export type LocatorCategory =
  | 'Veterinary Clinic'
  | 'Pet Hotel'
  | 'Adoption Center'
  | 'Pet Cremation'
  | 'Pet Cemetery'
  | 'Pet Store'
  | 'Pet Accessories Shop';

export type BookingServiceType = 'Vet check-up' | 'Grooming' | 'Pet hotel stay';

export type OrderStatus = 'Placed' | 'Preparing' | 'Out for delivery' | 'Delivered';

export type PaymentMethod = 'GCash' | 'Maya' | 'Card' | 'COD';

export type FulfillmentType = 'delivery' | 'pickup';

export type PhilippineCity = string;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  city: PhilippineCity;
  sellerId?: string;
  phone?: string;
  shippingAddress?: string;
  postalCode?: string;
}

export interface SellerProfile {
  id: string;
  ownerUid?: string;
  businessName: string;
  ownerName: string;
  category: LocatorCategory;
  city: PhilippineCity;
  status: 'approved' | 'pending' | 'rejected';
  rating: number;
  joinedAt: string;
  availableBalance: number;
  totalWithdrawn: number;
}

export interface Product {
  id: string;
  sellerId: string;
  sellerOwnerUid?: string;
  sellerStatus?: 'approved' | 'pending' | 'rejected';
  sellerName: string;
  name: string;
  category: ProductCategory;
  price: number; // in PHP
  stock: number;
  rating: number;
  reviewCount: number;
  city: PhilippineCity;
  lat: number;
  lng: number;
  image: string;
  description: string;
  kind: 'product';
}

export interface ServiceListing {
  id: string;
  sellerId: string;
  sellerOwnerUid?: string;
  sellerStatus?: 'approved' | 'pending' | 'rejected';
  sellerName: string;
  name: string;
  serviceType: BookingServiceType;
  price: number; // in PHP
  durationLabel: string;
  rating: number;
  city: PhilippineCity;
  image: string;
  description: string;
  kind: 'service';
}

export interface Place {
  id: string;
  name: string;
  category: LocatorCategory;
  city: PhilippineCity;
  address: string;
  lat: number;
  lng: number;
  phone: string;
  rating: number;
  reviewCount: number;
  isOpen: boolean;
  is24Hours: boolean;
  hoursLabel: string;
  sellerId?: string;
  sellerStatus?: 'approved' | 'pending' | 'rejected';
}

export interface AdoptablePet {
  id: string;
  name: string;
  species: 'Dog' | 'Cat';
  breed: string;
  ageLabel: string;
  ageGroup: 'Puppy/Kitten' | 'Young' | 'Adult';
  city: PhilippineCity;
  shelterName: string;
  adoptionFee: number; // 0% platform commission — goes 100% to shelter
  vaccinated: boolean;
  spayedNeutered: boolean;
  story: string;
  image: string;
  status: 'Available' | 'Application Pending' | 'Adopted';
}

export interface Review {
  id: string;
  targetId: string; // productId, serviceId, or placeId
  targetName: string;
  targetType: 'product' | 'service' | 'place';
  customerId: string;
  customerUid?: string;
  customerName: string;
  orderId?: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedPurchase: boolean;
}

export interface CommissionRates {
  products: number; // e.g., 10 for 10%
  services: number; // e.g., 12 for 12%
  adoption: number; // 0 for 0%
}

export interface OrderItem {
  itemId: string;
  kind: 'product' | 'service';
  name: string;
  categoryLabel: string;
  sellerId: string;
  sellerOwnerUid?: string;
  sellerName: string;
  unitPrice: number;
  quantity: number;
  itemTotal: number;
  commissionRate: number;
  platformCommission: number;
  sellerPayout: number;
  image: string;
  bookingDate?: string;
  bookingTime?: string;
  petNotes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerUid?: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  shippingAddress: string;
  city: PhilippineCity;
  postalCode: string;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentGateway: 'PayMongo' | 'Xendit' | 'COD';
  shippingFee: number;
  subtotal: number;
  totalPaid: number;
  totalCommission: number;
  totalSellerPayout: number;
  sellerOwnerUids?: string[];
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string;
  hasReviewed?: boolean;
}

export type PayoutMethod = 'GCash' | 'Maya' | 'Bank Transfer';

export interface PayoutRequest {
  id: string;
  sellerId: string;
  sellerOwnerUid?: string;
  sellerName: string;
  amount: number;
  payoutMethod?: PayoutMethod;
  accountName?: string;
  accountNumber?: string;
  referenceNumber?: string;
  status: 'Processing' | 'Paid';
  requestedAt: string;
}

export interface AdoptionApplication {
  id: string;
  petId: string;
  petName: string;
  applicantUid?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  city: PhilippineCity;
  homeType: string;
  notes: string;
  shelterFee: number;
  platformCommission: 0;
  submittedAt: string;
}

export interface CartItem {
  id: string;
  kind: 'product' | 'service';
  productOrServiceId: string;
  sellerId: string;
  sellerName: string;
  name: string;
  categoryLabel: string;
  unitPrice: number;
  quantity: number;
  image: string;
  maxStock: number;
  bookingDate?: string;
  bookingTime?: string;
  petNotes?: string;
}

export interface BootstrapPayload {
  products: Product[];
  services: ServiceListing[];
  places: Place[];
  pets: AdoptablePet[];
  reviews: Review[];
  sellers: SellerProfile[];
  orders: Order[];
  payouts: PayoutRequest[];
  adoptionApplications: AdoptionApplication[];
  commissionRates: CommissionRates;
}
