import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  BootstrapPayload,
  CartItemInput,
  CartValidationResult,
  Category,
  CountryInfo,
  CurrencyInfo,
  CustomerUser,
  LanguageCode,
  MoqViolation,
  PaymentMethod,
  Product,
  ShippingMethod,
  ShippingZone,
  StoreSettings,
  SupportContact,
} from '../types.ts';
import { apiRequest } from '../lib/api.ts';
import { LANGUAGES, translate } from '../lib/i18n.ts';

export type AppPage =
  | 'home'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'account'
  | 'about'
  | 'contact'
  | 'admin';

interface StoreContextValue {
  loading: boolean;
  settings: StoreSettings | null;
  categories: Category[];
  countries: CountryInfo[];
  currencies: CurrencyInfo[];
  shippingZones: ShippingZone[];
  supportContacts: SupportContact[];
  featuredProducts: Product[];
  refreshBootstrap: () => Promise<void>;

  // Navigation
  page: AppPage;
  activeCategory: string;
  activeProductId: string | null;
  searchQuery: string;
  navigate: (page: AppPage, opts?: { category?: string; productId?: string; search?: string }) => void;
  setSearchQuery: (q: string) => void;

  // Locale, Country & Currency
  selectedCountry: CountryInfo;
  selectedCurrency: CurrencyInfo;
  language: LanguageCode;
  isRtl: boolean;
  setCountryByCode: (code: string) => void;
  setCurrencyByCode: (code: string) => void;
  setLanguage: (lang: LanguageCode) => void;
  formatPrice: (usdAmount: number) => string;
  t: (key: string) => string;

  // Cart & Server-Validated MOQ
  cartItems: CartItemInput[];
  cartValidation: CartValidationResult | null;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  setShippingMethod: (m: ShippingMethod) => void;
  setPaymentMethod: (m: PaymentMethod) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addCartItems: (items: CartItemInput[]) => void;
  updateCartItemQty: (id: string, qty: number) => void;
  removeCartItem: (id: string) => void;
  clearCart: () => void;
  revalidateCart: (overrideCountry?: string) => Promise<CartValidationResult | null>;

  // MOQ Alert Modal & Quick View
  moqModal: MoqViolation | null;
  setMoqModal: (v: MoqViolation | null) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  // Customer Auth & Wishlist
  user: CustomerUser | null;
  userToken: string | null;
  setAuthSession: (token: string | null, user: CustomerUser | null) => void;
  logoutUser: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;

  // Admin Session (in-memory Bearer token)
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const DEFAULT_COUNTRY: CountryInfo = {
  code: 'AE',
  name: 'United Arab Emirates',
  flag: '🇦🇪',
  dialCode: '+971',
  currencyCode: 'AED',
  shippingZoneId: 'zone-gcc',
};

const DEFAULT_CURRENCY: CurrencyInfo = {
  code: 'USD',
  name: 'US Dollar',
  symbol: '$',
  rateFromUsd: 1,
  decimals: 2,
  updatedAt: '',
};

const CART_STORAGE_KEY = 'maison_alnoor_cart_v1';
const GUEST_WISHLIST_KEY = 'maison_alnoor_wishlist_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [countries, setCountries] = useState<CountryInfo[]>([DEFAULT_COUNTRY]);
  const [currencies, setCurrencies] = useState<CurrencyInfo[]>([DEFAULT_CURRENCY]);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>([]);
  const [supportContacts, setSupportContacts] = useState<SupportContact[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);

  const [page, setPage] = useState<AppPage>('home');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('AE');
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>('USD');
  const [language, setLanguageState] = useState<LanguageCode>('en');

  const [cartItems, setCartItems] = useState<CartItemInput[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItemInput[]) : [];
    } catch {
      return [];
    }
  });
  const [cartValidation, setCartValidation] = useState<CartValidationResult | null>(null);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [moqModal, setMoqModal] = useState<MoqViolation | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // Auth tokens kept strictly in React memory (never localStorage)
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [userToken, setUserToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const refreshBootstrap = useCallback(async () => {
    try {
      const [boot, prods] = await Promise.all([
        apiRequest<BootstrapPayload>('/api/bootstrap'),
        apiRequest<{ items: Product[] }>('/api/products?limit=24'),
      ]);
      setSettings(boot.settings);
      setCategories(boot.categories);
      setCountries(boot.countries);
      setCurrencies(boot.currencies);
      setShippingZones(boot.shippingZones);
      setSupportContacts(boot.supportContacts);
      setFeaturedProducts(prods.items);
    } catch (err) {
      console.error('Bootstrap failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  // Persist non-sensitive shopping bag to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(guestWishlist));
    } catch {
      // ignore
    }
  }, [guestWishlist]);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.code === selectedCountryCode) || countries[0] || DEFAULT_COUNTRY,
    [countries, selectedCountryCode],
  );

  const selectedCurrency = useMemo(
    () => currencies.find((c) => c.code === selectedCurrencyCode) || currencies[0] || DEFAULT_CURRENCY,
    [currencies, selectedCurrencyCode],
  );

  const isRtl = useMemo(
    () => Boolean(LANGUAGES.find((l) => l.code === language)?.rtl),
    [language],
  );

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [isRtl, language]);

  const setCountryByCode = useCallback(
    (code: string) => {
      setSelectedCountryCode(code);
      const found = countries.find((c) => c.code === code);
      if (found && currencies.some((cur) => cur.code === found.currencyCode)) {
        setSelectedCurrencyCode(found.currencyCode);
      }
    },
    [countries, currencies],
  );

  const setCurrencyByCode = useCallback((code: string) => {
    setSelectedCurrencyCode(code);
  }, []);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
  }, []);

  const formatPrice = useCallback(
    (usdAmount: number) => {
      const converted = usdAmount * selectedCurrency.rateFromUsd;
      const formatted = converted.toLocaleString('en-US', {
        minimumFractionDigits: selectedCurrency.decimals,
        maximumFractionDigits: selectedCurrency.decimals,
      });
      return `${selectedCurrency.symbol}${formatted}`;
    },
    [selectedCurrency],
  );

  const t = useCallback((key: string) => translate(language, key), [language]);

  const revalidateCart = useCallback(
    async (overrideCountry?: string): Promise<CartValidationResult | null> => {
      try {
        const res = await apiRequest<CartValidationResult>('/api/cart/validate', {
          method: 'POST',
          body: {
            items: cartItems,
            countryCode: overrideCountry || selectedCountry.code,
            shippingMethod,
            paymentMethod,
          },
        });
        setCartValidation(res);
        return res;
      } catch (err) {
        console.error('Cart validation error:', err);
        return null;
      }
    },
    [cartItems, selectedCountry.code, shippingMethod, paymentMethod],
  );

  useEffect(() => {
    void revalidateCart();
  }, [revalidateCart]);

  const addCartItems = useCallback((incoming: CartItemInput[]) => {
    setCartItems((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        if (item.quantity <= 0) continue;
        const idx = next.findIndex(
          (x) =>
            x.productId === item.productId &&
            x.size === item.size &&
            x.colorId === item.colorId &&
            x.fabricId === item.fabricId &&
            x.styleId === item.styleId &&
            x.designId === item.designId,
        );
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        } else {
          next.push(item);
        }
      }
      return next;
    });
  }, []);

  const updateCartItemQty = useCallback((id: string, qty: number) => {
    setCartItems((prev) =>
      qty <= 0 ? prev.filter((item) => item.id !== id) : prev.map((item) => (item.id === id ? { ...item, quantity: qty } : item)),
    );
  }, []);

  const removeCartItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const navigate = useCallback(
    (nextPage: AppPage, opts?: { category?: string; productId?: string; search?: string }) => {
      setPage(nextPage);
      if (opts?.category !== undefined) setActiveCategory(opts.category);
      if (opts?.productId !== undefined) setActiveProductId(opts.productId);
      if (opts?.search !== undefined) setSearchQuery(opts.search);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const setAuthSession = useCallback((token: string | null, nextUser: CustomerUser | null) => {
    setUserToken(token);
    setUser(nextUser);
  }, []);

  const logoutUser = useCallback(() => {
    setUserToken(null);
    setUser(null);
  }, []);

  const wishlistIds = user ? user.wishlist : guestWishlist;

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (user && userToken) {
        try {
          const res = await apiRequest<{ wishlist: string[] }>('/api/account/wishlist/toggle', {
            method: 'POST',
            token: userToken,
            body: { productId },
          });
          setUser((prev) => (prev ? { ...prev, wishlist: res.wishlist } : prev));
        } catch (err) {
          console.error('Wishlist toggle error:', err);
        }
      } else {
        setGuestWishlist((prev) =>
          prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
        );
      }
    },
    [user, userToken],
  );

  const value: StoreContextValue = {
    loading,
    settings,
    categories,
    countries,
    currencies,
    shippingZones,
    supportContacts,
    featuredProducts,
    refreshBootstrap,
    page,
    activeCategory,
    activeProductId,
    searchQuery,
    navigate,
    setSearchQuery,
    selectedCountry,
    selectedCurrency,
    language,
    isRtl,
    setCountryByCode,
    setCurrencyByCode,
    setLanguage,
    formatPrice,
    t,
    cartItems,
    cartValidation,
    shippingMethod,
    paymentMethod,
    setShippingMethod,
    setPaymentMethod,
    cartDrawerOpen,
    setCartDrawerOpen,
    addCartItems,
    updateCartItemQty,
    removeCartItem,
    clearCart,
    revalidateCart,
    moqModal,
    setMoqModal,
    quickViewProduct,
    setQuickViewProduct,
    searchOpen,
    setSearchOpen,
    user,
    userToken,
    setAuthSession,
    logoutUser,
    wishlistIds,
    toggleWishlist,
    adminToken,
    setAdminToken,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
