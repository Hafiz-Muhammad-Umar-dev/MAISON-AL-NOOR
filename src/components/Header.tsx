import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  Globe,
  Heart,
  Menu,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { CountrySelector } from './CountryPhoneSelector.tsx';
import { LANGUAGES } from '../lib/i18n.ts';

export const Header: React.FC = () => {
  const {
    settings,
    categories,
    countries,
    currencies,
    selectedCountry,
    selectedCurrency,
    setCountryByCode,
    setCurrencyByCode,
    language,
    setLanguage,
    page,
    navigate,
    cartValidation,
    cartItems,
    setCartDrawerOpen,
    wishlistIds,
    user,
    setSearchOpen,
    t,
  } = useStore();

  const [scrolled, setScrolled] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const isHeroTransparent = page === 'home' && !scrolled && !collectionsOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const messages = settings?.announcementMessages || [
    'Worldwide Express Shipping · Wholesale Orders Welcome',
  ];

  useEffect(() => {
    if (messages.length <= 1) return;
    const id = window.setInterval(() => {
      setAnnouncementIdx((i) => (i + 1) % messages.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [messages.length]);

  const bagCount =
    cartValidation?.totalPieces ??
    cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed top-0 inset-x-0 z-40">
      {/* Slim Dismissible Announcement Bar */}
      {!announcementDismissed && (
        <div className="bg-[#141311] text-[#EAE4DA] text-[11px] tracking-[0.14em] uppercase h-8 px-4 flex items-center justify-center relative">
          <span className="truncate text-center max-w-[85vw]">
            {messages[announcementIdx % messages.length]}
          </span>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Sticky Header */}
      <header
        className={`transition-all duration-300 ${
          isHeroTransparent
            ? 'bg-gradient-to-b from-black/55 to-transparent text-white border-b border-white/10'
            : 'bg-[#FAF9F6]/96 backdrop-blur-md text-[#171614] border-b border-[#E6E1D8]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          {/* Left: Mobile Trigger + Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-editorial text-xl lg:text-2xl font-semibold tracking-[0.18em] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {settings?.brandName || 'MAISON AL-NOOR'}
            </button>
          </div>

          {/* Center: Desktop Editorial Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] tracking-[0.04em]">
            <button
              type="button"
              onClick={() => navigate('home')}
              className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home'
                  ? 'border-[#A68A5B]'
                  : 'border-transparent hover:border-current/40'
              }`}
            >
              {t('nav.home')}
            </button>

            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'shop'
                  ? 'border-[#A68A5B]'
                  : 'border-transparent hover:border-current/40'
              }`}
            >
              {t('nav.shop')}
            </button>

            {/* Collections Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCollectionsOpen(true)}
              onMouseLeave={() => setCollectionsOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCollectionsOpen((v) => !v)}
                className="flex items-center gap-1 py-1 border-b border-transparent hover:border-current/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t('nav.collections')}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {collectionsOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[680px]">
                  <div className="bg-white border border-[#E6E1D8] shadow-2xl p-6 text-[#171614] grid grid-cols-3 gap-4">
                    {categories.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => {
                          setCollectionsOpen(false);
                          navigate('shop', { category: cat.slug });
                        }}
                        className="group text-left flex items-center gap-3 p-2 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                      >
                        <img
                          src={cat.image}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-16 object-cover object-top shrink-0 bg-[#F2EFEA]"
                        />
                        <div className="min-w-0">
                          <div className="font-editorial text-base font-medium text-[#171614] group-hover:text-[#8C7248] transition-colors truncate">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-[#68635B] truncate">
                            {cat.subtitle}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('shop', { category: 'new-arrivals' })}
              className="py-1 border-b border-transparent hover:border-current/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('nav.newArrivals')}
            </button>

            <button
              type="button"
              onClick={() => navigate('shop', { category: 'best-sellers' })}
              className="py-1 border-b border-transparent hover:border-current/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('nav.bestSellers')}
            </button>

            <button
              type="button"
              onClick={() => navigate('about')}
              className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'about'
                  ? 'border-[#A68A5B]'
                  : 'border-transparent hover:border-current/40'
              }`}
            >
              {t('nav.about')}
            </button>

            <button
              type="button"
              onClick={() => navigate('contact')}
              className={`py-1 border-b transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'contact'
                  ? 'border-[#A68A5B]'
                  : 'border-transparent hover:border-current/40'
              }`}
            >
              {t('nav.contact')}
            </button>
          </nav>

          {/* Right: International Controls & Utility Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Country Selector (Desktop) */}
            <div className="hidden xl:block">
              <CountrySelector
                countries={countries}
                value={selectedCountry.code}
                onChange={(c) => setCountryByCode(c.code)}
                compact
                dark={isHeroTransparent}
              />
            </div>

            {/* Currency Selector (Desktop) */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setCurrencyOpen((v) => !v);
                  setLangOpen(false);
                }}
                className="flex items-center gap-1 text-xs py-1 px-1.5 hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-medium">{selectedCurrency.code}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>
              {currencyOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white border border-[#E6E1D8] shadow-xl py-1 text-[#171614] z-50">
                  {currencies.map((cur) => (
                    <button
                      key={cur.code}
                      type="button"
                      onClick={() => {
                        setCurrencyByCode(cur.code);
                        setCurrencyOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-xs flex items-center justify-between hover:bg-[#FAF9F6] cursor-pointer ${
                        cur.code === selectedCurrency.code ? 'bg-[#F2EFEA] font-semibold' : ''
                      }`}
                    >
                      <span>{cur.code} · {cur.name}</span>
                      <span className="text-[#68635B]">{cur.symbol.trim()}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Language Selector (Desktop) */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setLangOpen((v) => !v);
                  setCurrencyOpen(false);
                }}
                aria-label="Select language"
                className="flex items-center gap-1 text-xs py-1 px-1.5 hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{LANGUAGES.find((l) => l.code === language)?.nativeLabel}</span>
              </button>
              {langOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-[#E6E1D8] shadow-xl py-1 text-[#171614] z-50">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code);
                        setLangOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-xs flex items-center justify-between hover:bg-[#FAF9F6] cursor-pointer ${
                        lang.code === language ? 'bg-[#F2EFEA] font-semibold' : ''
                      }`}
                    >
                      <span>{lang.label}</span>
                      <span className="text-[#68635B]">{lang.nativeLabel}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog"
              className="p-2 hover:opacity-70 transition-opacity cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            {/* Wishlist */}
            <button
              type="button"
              onClick={() => navigate('account')}
              aria-label="Wishlist"
              className="relative p-2 hover:opacity-70 transition-opacity hidden sm:inline-flex cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-0.5 right-0.5 text-[10px] font-medium leading-none tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            {/* Customer Account */}
            <button
              type="button"
              onClick={() => navigate('account')}
              aria-label={user ? `Account: ${user.fullName}` : 'Customer account'}
              className="p-2 hover:opacity-70 transition-opacity cursor-pointer"
            >
              <User className="w-[18px] h-[18px]" />
            </button>

            {/* Admin Portal */}
            <button
              type="button"
              onClick={() => navigate('admin')}
              aria-label="Admin dashboard"
              title="Admin Dashboard"
              className="p-2 hover:opacity-70 transition-opacity hidden sm:inline-flex cursor-pointer"
            >
              <Shield className="w-[18px] h-[18px]" />
            </button>

            {/* Shopping Bag */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="relative flex items-center gap-1.5 py-2 px-2 hover:opacity-75 transition-opacity cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <span className="text-xs font-medium tabular-nums">({bagCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[84vw] max-w-sm bg-[#FAF9F6] text-[#171614] h-full flex flex-col overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#E6E1D8]">
              <span className="font-editorial text-lg font-semibold tracking-[0.16em]">
                {settings?.brandName || 'MAISON AL-NOOR'}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-6 flex flex-col gap-4 text-base">
              {(
                [
                  ['home', t('nav.home'), undefined],
                  ['shop', t('nav.shop'), 'all'],
                  ['shop', t('nav.newArrivals'), 'new-arrivals'],
                  ['shop', t('nav.bestSellers'), 'best-sellers'],
                  ['about', t('nav.about'), undefined],
                  ['contact', t('nav.contact'), undefined],
                  ['account', 'Customer Account', undefined],
                  ['admin', 'Admin Dashboard', undefined],
                ] as const
              ).map(([target, label, cat], idx) => (
                <button
                  key={`${target}-${idx}`}
                  type="button"
                  onClick={() => {
                    navigate(target, cat ? { category: cat } : undefined);
                    setMobileMenuOpen(false);
                  }}
                  className="text-left font-editorial text-2xl py-1 border-b border-[#E6E1D8]/70 hover:text-[#8C7248] transition-colors cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="px-6 py-4 space-y-4 border-t border-[#E6E1D8] mt-auto bg-white">
              <CountrySelector
                countries={countries}
                value={selectedCountry.code}
                onChange={(c) => setCountryByCode(c.code)}
                label="Shipping Country"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Currency</label>
                  <select
                    value={selectedCurrency.code}
                    onChange={(e) => setCurrencyByCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E6E1D8]"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.symbol.trim()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as typeof language)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E6E1D8]"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.nativeLabel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
