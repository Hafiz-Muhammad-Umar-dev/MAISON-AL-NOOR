export type SizeCode = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type LanguageCode = 'en' | 'ar' | 'fr' | 'ur';

export type PaymentMethod = 'paypal' | 'card' | 'bank_transfer';

export type ShippingMethod = 'standard' | 'express';

export type OrderStatus = 'pending' | 'confirmed' | 'in_production' | 'shipped' | 'completed' | 'cancelled';

export interface ProductOption {
  id: string;
  label: string;
  priceDeltaUsd: number;
  hex?: string;
  image?: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  craftNotes: string;
  basePriceUsd: number;
  weightKg: number;
  moq: number;
  stock: number;
  images: string[];
  colors: ProductOption[];
  sizes: ProductOption[];
  fabrics: ProductOption[];
  styles: ProductOption[];
  designs: ProductOption[];
  isNewArrival: boolean;
  isBestSeller: boolean;
  isLuxury: boolean;
  active: boolean;
  createdAt: string;
}

export interface Category {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
}

export interface CountryInfo {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
  currencyCode: string;
  shippingZoneId: string;
}

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  rateFromUsd: number;
  decimals: number;
  updatedAt: string;
}

export interface ShippingWeightBracket {
  maxKg: number;
  standardUsd: number;
  expressUsd: number;
}

export interface ShippingZone {
  id: string;
  name: string;
  description: string;
  standardDays: string;
  expressDays: string;
  standardEnabled: boolean;
  expressEnabled: boolean;
  extraKgStandardUsd: number;
  extraKgExpressUsd: number;
  brackets: ShippingWeightBracket[];
}

export interface SupportContact {
  id: string;
  name: string;
  department: string;
  countryCode: string;
  phoneNumber: string;
  availability: string;
}

export interface PopupSettings {
  enabled: boolean;
  heading: string;
  subtext: string;
  delaySeconds: number;
  cooldownDays: number;
  image: string;
}

export interface StoreSettings {
  brandName: string;
  cartMoq: number;
  paymentFeePercent: number;
  announcementMessages: string[];
  supportEmail: string;
  bankDetails: {
    bankName: string;
    accountName: string;
    iban: string;
    swift: string;
    branch: string;
  };
  socialLinks: {
    instagram: string;
    tiktok: string;
    pinterest: string;
    youtube: string;
  };
  enabledLanguages: LanguageCode[];
  popup: PopupSettings;
  exchangeRateUpdatedAt: string;
}

export interface CartItemInput {
  id: string;
  productId: string;
  size: SizeCode;
  colorId: string;
  fabricId: string;
  styleId: string;
  designId: string;
  quantity: number;
}

export interface ValidatedCartItem extends CartItemInput {
  sku: string;
  productName: string;
  image: string;
  colorLabel: string;
  colorHex: string;
  fabricLabel: string;
  styleLabel: string;
  designLabel: string;
  unitPriceUsd: number;
  lineTotalUsd: number;
  weightKg: number;
  lineWeightKg: number;
  productMoq: number;
  stock: number;
}

export interface MoqViolation {
  type: 'product' | 'cart';
  productId?: string;
  productName?: string;
  required: number;
  current: number;
  missing: number;
}

export interface ShippingQuote {
  zoneId: string;
  zoneName: string;
  totalWeightKg: number;
  standardUsd: number;
  expressUsd: number;
  standardDays: string;
  expressDays: string;
  standardEnabled: boolean;
  expressEnabled: boolean;
}

export interface CartValidationResult {
  items: ValidatedCartItem[];
  totalPieces: number;
  totalWeightKg: number;
  itemsSubtotalUsd: number;
  shippingQuote: ShippingQuote | null;
  selectedShippingUsd: number;
  subtotalBeforeFeeUsd: number;
  paymentFeePercent: number;
  paymentFeeUsd: number;
  grandTotalUsd: number;
  cartMoq: number;
  moqViolations: MoqViolation[];
  stockErrors: string[];
  valid: boolean;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  countryCode: string;
  dialCode: string;
  phone: string;
  city: string;
  state: string;
  postalCode: string;
  addressLine1: string;
  addressLine2?: string;
  isDefault?: boolean;
}

export interface CustomerUser {
  id: string;
  email: string;
  fullName: string;
  countryCode: string;
  dialCode: string;
  phone: string;
  role: 'customer' | 'admin';
  emailVerified: boolean;
  addresses: Address[];
  wishlist: string[];
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerEmail: string;
  customerName: string;
  shippingAddress: Address;
  items: ValidatedCartItem[];
  totalPieces: number;
  totalWeightKg: number;
  currencyCode: string;
  currencySymbol: string;
  exchangeRateSnapshot: number;
  itemsSubtotalUsd: number;
  shippingZoneName: string;
  shippingMethod: ShippingMethod;
  shippingCostUsd: number;
  paymentMethod: PaymentMethod;
  paymentFeePercent: number;
  paymentFeeUsd: number;
  grandTotalUsd: number;
  grandTotalCurrency: number;
  paymentStatus: 'paid' | 'awaiting_transfer' | 'pending' | 'failed';
  paymentReference: string;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  countryCode: string;
  dialCode: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface BootstrapPayload {
  settings: StoreSettings;
  categories: Category[];
  countries: CountryInfo[];
  currencies: CurrencyInfo[];
  shippingZones: ShippingZone[];
  supportContacts: SupportContact[];
}
