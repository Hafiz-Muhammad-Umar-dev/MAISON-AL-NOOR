import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import type { CartItemInput, Product, SizeCode } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';

interface PricingQuote {
  sampleUnitPriceUsd: number;
  breakdown: Array<{ size: string; quantity: number; unitPriceUsd: number; lineTotalUsd: number }>;
  totalQuantity: number;
  totalUsd: number;
  moq: number;
  moqSatisfied: boolean;
  missingPieces: number;
  stock: number;
}

export const ProductDetailPage: React.FC = () => {
  const {
    activeProductId,
    featuredProducts,
    navigate,
    formatPrice,
    addCartItems,
    setCartDrawerOpen,
    setMoqModal,
    wishlistIds,
    toggleWishlist,
    selectedCountry,
    shippingZones,
    t,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const [colorId, setColorId] = useState('');
  const [fabricId, setFabricId] = useState('');
  const [styleId, setStyleId] = useState('');
  const [designId, setDesignId] = useState('');
  const [sizeQuantities, setSizeQuantities] = useState<Record<SizeCode, number>>({
    S: 1,
    M: 2,
    L: 1,
    XL: 0,
    XXL: 0,
  });

  const [quote, setQuote] = useState<PricingQuote | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);
  const [openAccordion, setOpenAccordion] = useState<'details' | 'shipping' | null>('details');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const id = activeProductId || featuredProducts[0]?.id;
      if (!id) {
        setLoading(false);
        return;
      }
      try {
        const res = await apiRequest<{ product: Product }>(`/api/products/${id}`);
        if (!cancelled) {
          const p = res.product;
          setProduct(p);
          setColorId(p.colors[0]?.id || '');
          setFabricId(p.fabrics[0]?.id || '');
          setStyleId(p.styles[0]?.id || '');
          setDesignId(p.designs[0]?.id || '');
          setActiveImageIdx(0);
          // Initialize sensible starting quantities slightly below or at MOQ
          setSizeQuantities({
            S: 1,
            M: Math.min(2, Math.max(1, p.moq - 2)),
            L: 1,
            XL: 0,
            XXL: 0,
          });
        }
      } catch (err) {
        console.error('Failed to load product:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [activeProductId, featuredProducts]);

  // Live server-authoritative price & MOQ calculation
  useEffect(() => {
    if (!product || !colorId || !fabricId || !styleId || !designId) return;
    let cancelled = false;
    const calc = async () => {
      try {
        const res = await apiRequest<PricingQuote>('/api/pricing/calculate', {
          method: 'POST',
          body: {
            productId: product.id,
            colorId,
            fabricId,
            styleId,
            designId,
            sizeQuantities,
          },
        });
        if (!cancelled) setQuote(res);
      } catch (err) {
        console.error('Pricing calc failed:', err);
      }
    };
    void calc();
    return () => {
      cancelled = true;
    };
  }, [product, colorId, fabricId, styleId, designId, sizeQuantities]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const selectedColor = product.colors.find((c) => c.id === colorId);
    const base = [...product.images];
    if (selectedColor?.image && !base.includes(selectedColor.image)) {
      return [selectedColor.image, ...base];
    }
    if (selectedColor?.image) {
      return [selectedColor.image, ...base.filter((img) => img !== selectedColor.image)];
    }
    return base;
  }, [product, colorId]);

  const activeZone = shippingZones.find((z) => z.id === selectedCountry.shippingZoneId);

  if (loading) {
    return (
      <div className="pt-32 pb-24 max-w-[1440px] mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
        <div className="lg:col-span-7 aspect-[3/4] bg-[#EAE5DC]" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-4 w-32 bg-[#EAE5DC]" />
          <div className="h-10 w-3/4 bg-[#EAE5DC]" />
          <div className="h-24 w-full bg-[#EAE5DC]" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-36 pb-24 text-center px-6">
        <h2 className="font-editorial text-4xl">Design Not Found</h2>
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'all' })}
          className="mt-6 bg-[#171614] text-white px-7 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
        >
          Return to Collection
        </button>
      </div>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const totalSelectedQty = Object.values(sizeQuantities).reduce((s, n) => s + n, 0);

  const adjustSizeQty = (size: SizeCode, delta: number) => {
    setSizeQuantities((prev) => ({
      ...prev,
      [size]: Math.max(0, Math.min(product.stock, (prev[size] || 0) + delta)),
    }));
  };

  const handleCommitToCart = async (goCheckout: boolean) => {
    // Re-verify directly with server pricing/MOQ engine
    const verified = await apiRequest<PricingQuote>('/api/pricing/calculate', {
      method: 'POST',
      body: {
        productId: product.id,
        colorId,
        fabricId,
        styleId,
        designId,
        sizeQuantities,
      },
    });
    setQuote(verified);

    if (!verified.moqSatisfied) {
      setMoqModal({
        type: 'product',
        productId: product.id,
        productName: product.name,
        required: verified.moq,
        current: verified.totalQuantity,
        missing: verified.missingPieces,
      });
      return;
    }

    const itemsToAdd: CartItemInput[] = verified.breakdown.map((b) => ({
      id: `${product.id}-${b.size}-${colorId}-${fabricId}-${styleId}-${designId}`,
      productId: product.id,
      size: b.size as SizeCode,
      colorId,
      fabricId,
      styleId,
      designId,
      quantity: b.quantity,
    }));

    addCartItems(itemsToAdd);
    setAddedFeedback(`Added ${verified.totalQuantity} pieces to your bag.`);
    window.setTimeout(() => setAddedFeedback(null), 3500);

    if (goCheckout) {
      navigate('checkout');
    } else {
      setCartDrawerOpen(true);
    }
  };

  const currentImg = galleryImages[activeImageIdx] || product.images[0];

  return (
    <div className="pt-[112px] pb-24">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#68635B] mb-8">
          <button
            type="button"
            onClick={() => navigate('shop', { category: product.categorySlug })}
            className="inline-flex items-center gap-1.5 hover:text-[#171614] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{product.categoryName}</span>
          </button>
          <span>/</span>
          <span className="text-[#171614] truncate">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* LEFT: STICKY PRODUCT GALLERY */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
            <div
              className="relative aspect-[3/4] w-full bg-white border border-[#E6E1D8] overflow-hidden group cursor-zoom-in"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setZoomOrigin({ x, y });
              }}
              onMouseLeave={() => setZoomOrigin(null)}
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null) return;
                const delta = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(delta) > 40 && galleryImages.length > 1) {
                  setActiveImageIdx((i) =>
                    delta > 0
                      ? (i - 1 + galleryImages.length) % galleryImages.length
                      : (i + 1) % galleryImages.length,
                  );
                }
                setTouchStartX(null);
              }}
              onClick={() => setLightboxOpen(true)}
            >
              <img
                src={currentImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top transition-transform duration-300 ease-out"
                style={
                  zoomOrigin
                    ? {
                        transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                        transform: 'scale(1.65)',
                      }
                    : undefined
                }
              />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
                aria-label="Open fullscreen gallery"
                className="absolute bottom-4 right-4 bg-white/90 hover:bg-white text-[#171614] p-2.5 shadow-sm transition-colors cursor-pointer"
              >
                <Expand className="w-4 h-4" />
              </button>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
                    }}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/85 hover:bg-white p-2 text-[#171614] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIdx((i) => (i + 1) % galleryImages.length);
                    }}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/85 hover:bg-white p-2 text-[#171614] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            <div className="grid grid-cols-4 gap-3">
              {galleryImages.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] bg-white overflow-hidden border transition-all cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-[#171614] opacity-100'
                      : 'border-[#E6E1D8] opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: CONTIGUOUS CUSTOMIZATION & WHOLESALE PURCHASE MODULE */}
          <div className="lg:col-span-6 space-y-7">
            {/* Header & Unboxed Metadata */}
            <div className="pb-6 border-b border-[#E6E1D8]">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#68635B] mb-2">
                <span>{product.categoryName}</span>
                <span>·</span>
                <span className="font-sku" translate="no">
                  SKU: {product.sku}
                </span>
                <span>·</span>
                <span>{product.stock > 0 ? `In Stock (${product.stock} pcs)` : 'Made to Order'}</span>
                <span>·</span>
                <span className="tabular-nums">{product.weightKg} kg / pc</span>
              </div>

              <h1 className="font-editorial text-4xl lg:text-[44px] font-medium text-[#171614] leading-[1.08]">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-2xl font-medium text-[#171614] tabular-nums">
                    {formatPrice(quote?.sampleUnitPriceUsd ?? product.basePriceUsd)}
                  </span>
                  <span className="text-xs text-[#68635B] ml-2">per customized piece</span>
                </div>
                <span className="text-xs font-medium text-[#8C7248]">
                  {t('product.minOrder')}: {product.moq} {t('product.pieces')}
                </span>
              </div>

              <p className="mt-4 text-sm text-[#4D4942] leading-relaxed">{product.description}</p>
            </div>

            {/* 1. VISUAL COLOR SELECTION */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#171614]">
                  Colorway
                </span>
                <span className="text-xs text-[#68635B]">
                  {product.colors.find((c) => c.id === colorId)?.label}
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((color) => {
                  const active = color.id === colorId;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => {
                        setColorId(color.id);
                        setActiveImageIdx(0);
                      }}
                      className={`flex items-center gap-2.5 px-3 py-2 border text-xs transition-all cursor-pointer ${
                        active
                          ? 'border-[#171614] bg-white font-medium'
                          : 'border-[#E6E1D8] bg-[#FAF9F6] hover:border-[#8C7248]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: color.hex || '#171614' }}
                      />
                      <span>{color.label}</span>
                      {color.priceDeltaUsd > 0 && (
                        <span className="text-[#8C7248] tabular-nums">
                          +{formatPrice(color.priceDeltaUsd)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. DYNAMIC CUSTOMIZATION: FABRIC, STYLE, DESIGN */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#171614] mb-2">
                  Fabric
                </label>
                <select
                  value={fabricId}
                  onChange={(e) => setFabricId(e.target.value)}
                  className="w-full bg-white border border-[#E6E1D8] px-3 py-2.5 text-xs text-[#171614] focus:outline-none focus:border-[#8C7248]"
                >
                  {product.fabrics.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} {f.priceDeltaUsd > 0 ? `(+${formatPrice(f.priceDeltaUsd)})` : '(Included)'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#171614] mb-2">
                  Silhouette Style
                </label>
                <select
                  value={styleId}
                  onChange={(e) => setStyleId(e.target.value)}
                  className="w-full bg-white border border-[#E6E1D8] px-3 py-2.5 text-xs text-[#171614] focus:outline-none focus:border-[#8C7248]"
                >
                  {product.styles.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} {s.priceDeltaUsd > 0 ? `(+${formatPrice(s.priceDeltaUsd)})` : '(Included)'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-[0.12em] uppercase text-[#171614] mb-2">
                  Atelier Design
                </label>
                <select
                  value={designId}
                  onChange={(e) => setDesignId(e.target.value)}
                  className="w-full bg-white border border-[#E6E1D8] px-3 py-2.5 text-xs text-[#171614] focus:outline-none focus:border-[#8C7248]"
                >
                  {product.designs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label} {d.priceDeltaUsd > 0 ? `(+${formatPrice(d.priceDeltaUsd)})` : '(Included)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. MULTI-SIZE INDEPENDENT QUANTITY MATRIX (S, M, L, XL, XXL) */}
            <div className="bg-white border border-[#E6E1D8] p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#171614]">
                    Size & Piece Allocation
                  </h2>
                  <p className="text-xs text-[#68635B] mt-0.5">
                    Select quantities across sizes. Minimum {product.moq} pieces total for this design.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#8C7248] hover:text-[#171614] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Size Chart</span>
                </button>
              </div>

              <div className="divide-y divide-[#F0ECE4]">
                {product.sizes.map((sz) => {
                  const code = sz.id as SizeCode;
                  const qty = sizeQuantities[code] || 0;
                  return (
                    <div
                      key={sz.id}
                      className="py-2.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-sm text-[#171614] w-16">
                          {sz.label}
                        </span>
                        {sz.priceDeltaUsd > 0 && (
                          <span className="text-[11px] text-[#68635B] tabular-nums">
                            +{formatPrice(sz.priceDeltaUsd)} tailoring
                          </span>
                        )}
                      </div>

                      <div className="flex items-center border border-[#DCD5C9] bg-[#FAF9F6]">
                        <button
                          type="button"
                          onClick={() => adjustSizeQty(code, -1)}
                          aria-label={`Decrease size ${code}`}
                          className="w-9 h-9 flex items-center justify-center text-[#171614] hover:bg-[#EAE4DA] transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={product.stock}
                          value={qty}
                          onChange={(e) =>
                            setSizeQuantities((prev) => ({
                              ...prev,
                              [code]: Math.max(0, Math.min(product.stock, parseInt(e.target.value, 10) || 0)),
                            }))
                          }
                          aria-label={`Quantity for size ${code}`}
                          className="w-12 h-9 text-center text-sm font-medium bg-white border-x border-[#DCD5C9] tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => adjustSizeQty(code, 1)}
                          aria-label={`Increase size ${code}`}
                          className="w-9 h-9 flex items-center justify-center text-[#171614] hover:bg-[#EAE4DA] transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live MOQ Progress & Allocation Summary */}
              <div className="mt-4 pt-4 border-t border-[#E6E1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-[#68635B]">Selected Pieces: </span>
                  <span className="font-semibold text-[#171614] tabular-nums">
                    {totalSelectedQty} / {product.moq} min
                  </span>
                  {totalSelectedQty < product.moq ? (
                    <span className="block text-[#9A5B25] mt-0.5">
                      Add {product.moq - totalSelectedQty} more piece{product.moq - totalSelectedQty === 1 ? '' : 's'} to satisfy product MOQ.
                    </span>
                  ) : (
                    <span className="block text-[#2E5E3E] mt-0.5">
                      Minimum order requirement met.
                    </span>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#68635B]">Estimated Allocation Total</div>
                  <div className="text-lg font-semibold text-[#171614] tabular-nums">
                    {formatPrice(quote?.totalUsd ?? 0)}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. PRIMARY CTAs */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => void handleCommitToCart(false)}
                  className="flex-1 bg-[#171614] text-white hover:bg-[#2E2C28] py-4 px-6 text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t('product.addToBag')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCommitToCart(true)}
                  className="flex-1 border border-[#171614] bg-white text-[#171614] hover:bg-[#F2EFEA] py-4 px-6 text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                >
                  {t('product.buyNow')}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label="Save to wishlist"
                  className={`px-4 py-4 border flex items-center justify-center transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-[#8C7248] text-[#8C7248] bg-[#FAF9F6]'
                      : 'border-[#E6E1D8] text-[#171614] hover:border-[#171614]'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>
              {addedFeedback && (
                <p className="text-xs text-[#2E5E3E] font-medium">{addedFeedback}</p>
              )}
            </div>

            {/* 5. ACCORDION: CRAFTSMANSHIP & INTERNATIONAL SHIPPING */}
            <div className="border-t border-[#E6E1D8] divide-y divide-[#E6E1D8]">
              <div>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'details' ? null : 'details')}
                  className="w-full py-4 flex items-center justify-between text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#8C7248]" />
                    Atelier Craftsmanship & Specifications
                  </span>
                  <span>{openAccordion === 'details' ? '−' : '+'}</span>
                </button>
                {openAccordion === 'details' && (
                  <div className="pb-4 text-sm text-[#4D4942] space-y-2 leading-relaxed">
                    <p>{product.craftNotes}</p>
                    <p className="text-xs text-[#68635B]">
                      Garment Weight: {product.weightKg} KG per piece · Individual Product MOQ: {product.moq} pieces · SKU:{' '}
                      <span className="font-sku" translate="no">
                        {product.sku}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'shipping' ? null : 'shipping')}
                  className="w-full py-4 flex items-center justify-between text-xs font-semibold tracking-[0.14em] uppercase text-[#171614] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#8C7248]" />
                    International Shipping to {selectedCountry.flag} {selectedCountry.name}
                  </span>
                  <span>{openAccordion === 'shipping' ? '−' : '+'}</span>
                </button>
                {openAccordion === 'shipping' && (
                  <div className="pb-4 text-sm text-[#4D4942] space-y-2 leading-relaxed">
                    {activeZone ? (
                      <>
                        <p>
                          Destination Zone: <strong>{activeZone.name}</strong>
                        </p>
                        <p className="text-xs text-[#68635B]">
                          Standard Delivery: {activeZone.standardDays} · Express Air Delivery: {activeZone.expressDays}. Exact freight is calculated automatically in checkout based on total parcel weight.
                        </p>
                      </>
                    ) : (
                      <p>Worldwide DHL Express & Aramex delivery calculated by parcel weight at checkout.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Gallery */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen gallery"
            className="absolute top-6 right-6 text-white/80 hover:text-white p-2 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={currentImg}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-h-[88vh] max-w-[90vw] object-contain"
          />
          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)}
                className="absolute left-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 cursor-pointer"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                onClick={() => setActiveImageIdx((i) => (i + 1) % galleryImages.length)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-3 cursor-pointer"
              >
                <ChevronRight className="w-7 h-7" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Size Chart Modal */}
      {sizeChartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-xl w-full p-8 border border-[#E6E1D8] shadow-2xl relative">
            <button
              type="button"
              onClick={() => setSizeChartOpen(false)}
              aria-label="Close size chart"
              className="absolute top-5 right-5 text-[#68635B] hover:text-[#171614] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-3xl text-[#171614] mb-2">
              International Modest Couture Size Guide
            </h3>
            <p className="text-xs text-[#68635B] mb-5">
              Measurements in inches. Gulf length standard (52–60).
            </p>
            <table className="w-full text-xs text-left border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-[#E6E1D8] text-[#68635B]">
                  <th className="py-2.5">Size</th>
                  <th className="py-2.5">Length (in)</th>
                  <th className="py-2.5">Bust (in)</th>
                  <th className="py-2.5">Sleeve (in)</th>
                  <th className="py-2.5">UK / EU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {[
                  ['S (52)', '52"', '38–40"', '27"', 'UK 8 / EU 36'],
                  ['M (54)', '54"', '40–42"', '28"', 'UK 10–12 / EU 38–40'],
                  ['L (56)', '56"', '42–44"', '29"', 'UK 14 / EU 42'],
                  ['XL (58)', '58"', '45–48"', '30"', 'UK 16 / EU 44'],
                  ['XXL (60)', '60"', '49–52"', '31"', 'UK 18–20 / EU 46–48'],
                ].map(([sz, len, bust, slv, intl]) => (
                  <tr key={sz}>
                    <td className="py-2.5 font-medium text-[#171614]">{sz}</td>
                    <td className="py-2.5">{len}</td>
                    <td className="py-2.5">{bust}</td>
                    <td className="py-2.5">{slv}</td>
                    <td className="py-2.5 text-[#68635B]">{intl}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
