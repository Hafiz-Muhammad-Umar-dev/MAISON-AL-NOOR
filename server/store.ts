import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CartItemInput,
  CartValidationResult,
  Category,
  ContactSubmission,
  CountryInfo,
  CurrencyInfo,
  CustomerUser,
  MoqViolation,
  OrderRecord,
  PaymentMethod,
  Product,
  ShippingMethod,
  ShippingQuote,
  ShippingZone,
  StoreSettings,
  SupportContact,
  ValidatedCartItem,
} from '../src/types.ts';
import {
  SEED_CATEGORIES,
  SEED_COUNTRIES,
  SEED_CURRENCIES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
  SEED_SHIPPING_ZONES,
  SEED_SUPPORT_CONTACTS,
} from './seedData.ts';

export interface StoredUser extends CustomerUser {
  passwordHash: string;
  passwordSalt: string;
  verificationToken?: string;
  resetToken?: string;
  resetTokenExpiresAt?: number;
}

export interface DatabaseState {
  settings: StoreSettings;
  adminCredentialHash?: string;
  adminCredentialSalt?: string;
  categories: Category[];
  products: Product[];
  countries: CountryInfo[];
  currencies: CurrencyInfo[];
  shippingZones: ShippingZone[];
  supportContacts: SupportContact[];
  users: StoredUser[];
  orders: OrderRecord[];
  newsletterSubscribers: Array<{ email: string; subscribedAt: string }>;
  contactSubmissions: ContactSubmission[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'maison-store.json');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export interface SessionPayload {
  sub: string;
  email: string;
  role: 'customer' | 'admin';
  exp: number;
}

export function signToken(payload: Omit<SessionPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function toPublicUser(user: StoredUser): CustomerUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    countryCode: user.countryCode,
    dialCode: user.dialCode,
    phone: user.phone,
    role: user.role,
    emailVerified: user.emailVerified,
    addresses: user.addresses,
    wishlist: user.wishlist,
    createdAt: user.createdAt,
  };
}

class Store {
  private state: DatabaseState;

  constructor() {
    this.state = this.loadInitialState();
  }

  private loadInitialState(): DatabaseState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<DatabaseState>;
        if (parsed && Array.isArray(parsed.products) && parsed.settings) {
          return {
            settings: { ...SEED_SETTINGS, ...parsed.settings },
            adminCredentialHash: parsed.adminCredentialHash,
            adminCredentialSalt: parsed.adminCredentialSalt,
            categories: parsed.categories?.length ? parsed.categories : structuredClone(SEED_CATEGORIES),
            products: parsed.products,
            countries: parsed.countries?.length ? parsed.countries : structuredClone(SEED_COUNTRIES),
            currencies: parsed.currencies?.length ? parsed.currencies : structuredClone(SEED_CURRENCIES),
            shippingZones: parsed.shippingZones?.length ? parsed.shippingZones : structuredClone(SEED_SHIPPING_ZONES),
            supportContacts: parsed.supportContacts?.length ? parsed.supportContacts : structuredClone(SEED_SUPPORT_CONTACTS),
            users: parsed.users || [],
            orders: parsed.orders || structuredClone(SEED_ORDERS),
            newsletterSubscribers: parsed.newsletterSubscribers || [],
            contactSubmissions: parsed.contactSubmissions || [],
          };
        }
      }
    } catch (err) {
      console.error('Failed to load persisted store, seeding fresh state:', err);
    }

    const fresh: DatabaseState = {
      settings: structuredClone(SEED_SETTINGS),
      categories: structuredClone(SEED_CATEGORIES),
      products: structuredClone(SEED_PRODUCTS),
      countries: structuredClone(SEED_COUNTRIES),
      currencies: structuredClone(SEED_CURRENCIES),
      shippingZones: structuredClone(SEED_SHIPPING_ZONES),
      supportContacts: structuredClone(SEED_SUPPORT_CONTACTS),
      users: [],
      orders: structuredClone(SEED_ORDERS),
      newsletterSubscribers: [],
      contactSubmissions: [],
    };
    this.persist(fresh);
    return fresh;
  }

  private persist(target: DatabaseState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmp = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf8');
      fs.renameSync(tmp, DATA_FILE);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  getState(): DatabaseState {
    return this.state;
  }

  save(): void {
    this.persist();
  }

  calculateShipping(countryCode: string | undefined, totalWeightKg: number): ShippingQuote | null {
    if (!countryCode) return null;
    const country = this.state.countries.find((c) => c.code.toUpperCase() === countryCode.toUpperCase());
    if (!country) return null;
    const zone = this.state.shippingZones.find((z) => z.id === country.shippingZoneId);
    if (!zone) return null;

    const effectiveWeight = Math.max(0.5, Number(totalWeightKg.toFixed(2)));
    const sorted = [...zone.brackets].sort((a, b) => a.maxKg - b.maxKg);
    let standardUsd = 0;
    let expressUsd = 0;

    const match = sorted.find((b) => effectiveWeight <= b.maxKg);
    if (match) {
      standardUsd = match.standardUsd;
      expressUsd = match.expressUsd;
    } else if (sorted.length > 0) {
      const top = sorted[sorted.length - 1];
      const extraKg = Math.ceil(effectiveWeight - top.maxKg);
      standardUsd = top.standardUsd + extraKg * zone.extraKgStandardUsd;
      expressUsd = top.expressUsd + extraKg * zone.extraKgExpressUsd;
    }

    return {
      zoneId: zone.id,
      zoneName: zone.name,
      totalWeightKg: effectiveWeight,
      standardUsd: Number(standardUsd.toFixed(2)),
      expressUsd: Number(expressUsd.toFixed(2)),
      standardDays: zone.standardDays,
      expressDays: zone.expressDays,
      standardEnabled: zone.standardEnabled,
      expressEnabled: zone.expressEnabled,
    };
  }

  calculateItemUnitPriceUsd(
    product: Product,
    opts: { size: string; colorId: string; fabricId: string; styleId: string; designId: string },
  ) {
    const sizeOpt = product.sizes.find((s) => s.id === opts.size) || product.sizes[0];
    const colorOpt = product.colors.find((c) => c.id === opts.colorId) || product.colors[0];
    const fabricOpt = product.fabrics.find((f) => f.id === opts.fabricId) || product.fabrics[0];
    const styleOpt = product.styles.find((s) => s.id === opts.styleId) || product.styles[0];
    const designOpt = product.designs.find((d) => d.id === opts.designId) || product.designs[0];

    const unitPriceUsd = Number(
      (
        product.basePriceUsd +
        (sizeOpt?.priceDeltaUsd || 0) +
        (colorOpt?.priceDeltaUsd || 0) +
        (fabricOpt?.priceDeltaUsd || 0) +
        (styleOpt?.priceDeltaUsd || 0) +
        (designOpt?.priceDeltaUsd || 0)
      ).toFixed(2),
    );

    return { unitPriceUsd, sizeOpt, colorOpt, fabricOpt, styleOpt, designOpt };
  }

  validateCart(params: {
    items: CartItemInput[];
    countryCode?: string;
    shippingMethod?: ShippingMethod;
    paymentMethod?: PaymentMethod;
  }): CartValidationResult {
    const validatedItems: ValidatedCartItem[] = [];
    const stockErrors: string[] = [];
    const productQtyMap = new Map<string, { product: Product; qty: number }>();

    for (const raw of params.items) {
      const qty = Math.max(0, Math.floor(Number(raw.quantity) || 0));
      if (qty <= 0) continue;
      const product = this.state.products.find((p) => p.id === raw.productId && p.active);
      if (!product) {
        stockErrors.push(`Product ${raw.productId} is no longer available.`);
        continue;
      }

      const { unitPriceUsd, sizeOpt, colorOpt, fabricOpt, styleOpt, designOpt } =
        this.calculateItemUnitPriceUsd(product, raw);

      const lineTotalUsd = Number((unitPriceUsd * qty).toFixed(2));
      const lineWeightKg = Number((product.weightKg * qty).toFixed(2));

      validatedItems.push({
        id: raw.id,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        image: colorOpt?.image || product.images[0],
        size: (sizeOpt?.id || raw.size) as CartItemInput['size'],
        colorId: colorOpt?.id || raw.colorId,
        colorLabel: colorOpt?.label || 'Standard',
        colorHex: colorOpt?.hex || '#171614',
        fabricId: fabricOpt?.id || raw.fabricId,
        fabricLabel: fabricOpt?.label || 'Standard',
        styleId: styleOpt?.id || raw.styleId,
        styleLabel: styleOpt?.label || 'Standard',
        designId: designOpt?.id || raw.designId,
        designLabel: designOpt?.label || 'Standard',
        quantity: qty,
        unitPriceUsd,
        lineTotalUsd,
        weightKg: product.weightKg,
        lineWeightKg,
        productMoq: product.moq,
        stock: product.stock,
      });

      const agg = productQtyMap.get(product.id);
      if (agg) {
        agg.qty += qty;
      } else {
        productQtyMap.set(product.id, { product, qty });
      }
    }

    const moqViolations: MoqViolation[] = [];

    for (const { product, qty } of productQtyMap.values()) {
      if (qty > product.stock) {
        stockErrors.push(`${product.name} has only ${product.stock} pieces currently in stock.`);
      }
      if (product.moq > 1 && qty < product.moq) {
        moqViolations.push({
          type: 'product',
          productId: product.id,
          productName: product.name,
          required: product.moq,
          current: qty,
          missing: product.moq - qty,
        });
      }
    }

    const totalPieces = validatedItems.reduce((sum, i) => sum + i.quantity, 0);
    const totalWeightKg = Number(validatedItems.reduce((sum, i) => sum + i.lineWeightKg, 0).toFixed(2));
    const itemsSubtotalUsd = Number(validatedItems.reduce((sum, i) => sum + i.lineTotalUsd, 0).toFixed(2));

    const cartMoq = Math.max(0, Number(this.state.settings.cartMoq) || 0);
    if (totalPieces > 0 && cartMoq > 0 && totalPieces < cartMoq) {
      moqViolations.push({
        type: 'cart',
        required: cartMoq,
        current: totalPieces,
        missing: cartMoq - totalPieces,
      });
    }

    const shippingQuote = totalPieces > 0 ? this.calculateShipping(params.countryCode, totalWeightKg) : null;
    const method: ShippingMethod = params.shippingMethod === 'express' ? 'express' : 'standard';
    let selectedShippingUsd = 0;
    if (shippingQuote) {
      if (method === 'express' && shippingQuote.expressEnabled) {
        selectedShippingUsd = shippingQuote.expressUsd;
      } else if (shippingQuote.standardEnabled) {
        selectedShippingUsd = shippingQuote.standardUsd;
      } else {
        selectedShippingUsd = shippingQuote.expressUsd;
      }
    }

    const subtotalBeforeFeeUsd = Number((itemsSubtotalUsd + selectedShippingUsd).toFixed(2));
    const paymentMethod: PaymentMethod = params.paymentMethod || 'bank_transfer';
    const feePct =
      paymentMethod === 'paypal' || paymentMethod === 'card'
        ? Math.max(0, Number(this.state.settings.paymentFeePercent) || 0)
        : 0;
    const paymentFeeUsd = Number(((subtotalBeforeFeeUsd * feePct) / 100).toFixed(2));
    const grandTotalUsd = Number((subtotalBeforeFeeUsd + paymentFeeUsd).toFixed(2));

    const valid = validatedItems.length > 0 && moqViolations.length === 0 && stockErrors.length === 0;

    return {
      items: validatedItems,
      totalPieces,
      totalWeightKg,
      itemsSubtotalUsd,
      shippingQuote,
      selectedShippingUsd,
      subtotalBeforeFeeUsd,
      paymentFeePercent: feePct,
      paymentFeeUsd,
      grandTotalUsd,
      cartMoq,
      moqViolations,
      stockErrors,
      valid,
    };
  }
}

export const store = new Store();
