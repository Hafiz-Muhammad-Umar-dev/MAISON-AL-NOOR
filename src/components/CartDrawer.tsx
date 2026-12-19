import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cartValidation,
    updateCartItemQty,
    removeCartItem,
    formatPrice,
    navigate,
    revalidateCart,
    setMoqModal,
    t,
  } = useStore();

  const items = cartValidation?.items || [];
  const totalPieces = cartValidation?.totalPieces || 0;
  const cartMoq = cartValidation?.cartMoq || 0;
  const cartMoqShortfall = Math.max(0, cartMoq - totalPieces);
  const progressPct = cartMoq > 0 ? Math.min(100, Math.round((totalPieces / cartMoq) * 100)) : 100;

  const handleCheckout = async () => {
    const latest = await revalidateCart();
    if (!latest || latest.items.length === 0) return;

    if (latest.moqViolations.length > 0) {
      // Prioritize individual product MOQ or cart-wide MOQ popup
      const violation =
        latest.moqViolations.find((v) => v.type === 'cart') || latest.moqViolations[0];
      setMoqModal(violation);
      return;
    }

    setCartDrawerOpen(false);
    navigate('checkout');
  };

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-[#FAF9F6] h-full flex flex-col shadow-2xl border-l border-[#E6E1D8]"
          >
            {/* Header */}
            <div className="px-6 py-5 bg-white border-b border-[#E6E1D8] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#8C7248]" />
                <h2 className="font-editorial text-2xl text-[#171614]">
                  {t('cart.title')}
                </h2>
                <span className="text-xs text-[#68635B] tabular-nums">
                  ({totalPieces} pcs)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Close bag"
                className="p-1.5 text-[#68635B] hover:text-[#171614] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart-Wide Wholesale MOQ Meter */}
            {cartMoq > 0 && items.length > 0 && (
              <div className="px-6 py-3.5 bg-[#F2EFEA] border-b border-[#E6E1D8]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#171614]">
                    Wholesale Cart MOQ: {cartMoq} Pieces
                  </span>
                  <span className="tabular-nums text-[#68635B]">
                    {totalPieces} / {cartMoq}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#DFD9CE] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      cartMoqShortfall === 0 ? 'bg-[#2E5E3E]' : 'bg-[#8C7248]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {cartMoqShortfall > 0 ? (
                  <p className="mt-1.5 text-[11px] text-[#9A5B25]">
                    Please add {cartMoqShortfall} more piece{cartMoqShortfall === 1 ? '' : 's'} to complete your order.
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[#2E5E3E]">
                    Cart minimum order quantity satisfied.
                  </p>
                )}
              </div>
            )}

            {/* Item List */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-8 h-8 text-[#C4BCB0] mb-3" />
                  <p className="text-sm text-[#68635B]">{t('cart.empty')}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('shop', { category: 'all' });
                    }}
                    className="mt-5 bg-[#171614] text-white px-6 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 pb-5 border-b border-[#E6E1D8] last:border-b-0"
                  >
                    <img
                      src={item.image}
                      alt={item.productName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-28 object-cover object-top bg-[#F2EFEA] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-sku text-[#68635B]" translate="no">
                            {item.sku} · Size {item.size}
                          </div>
                          <h3 className="font-editorial text-lg leading-snug text-[#171614] truncate">
                            {item.productName}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.id)}
                          aria-label="Remove item"
                          className="text-[#68635B] hover:text-[#9E2A2B] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-1 text-[11px] text-[#68635B] space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20 inline-block"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <span>{item.colorLabel}</span>
                        </div>
                        <div>
                          {item.fabricLabel} · {item.styleLabel}
                        </div>
                        <div>{item.designLabel}</div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center border border-[#DCD5C9] bg-white">
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#FAF9F6] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#FAF9F6] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="text-right">
                          <div className="text-xs font-semibold text-[#171614] tabular-nums">
                            {formatPrice(item.lineTotalUsd)}
                          </div>
                          <div className="text-[10px] text-[#68635B] tabular-nums">
                            {formatPrice(item.unitPriceUsd)} / pc
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* Product-Level MOQ Warnings inside Cart */}
              {cartValidation?.moqViolations
                .filter((v) => v.type === 'product')
                .map((v) => (
                  <div
                    key={v.productId}
                    className="p-3.5 bg-[#FFF8EE] border border-[#E7C99B] text-xs text-[#7D4B16] flex items-start gap-2.5"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <strong>{v.productName}:</strong> Minimum {v.required} pieces required (currently {v.current}). Add {v.missing} more.
                    </div>
                  </div>
                ))}
            </div>

            {/* Footer Totals & Checkout */}
            {items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#E6E1D8] space-y-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#68635B]">
                    <span>Total Pieces / Weight</span>
                    <span className="tabular-nums">
                      {totalPieces} pcs · {cartValidation?.totalWeightKg ?? 0} kg
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#171614]">
                    <span>Items Subtotal</span>
                    <span className="tabular-nums">
                      {formatPrice(cartValidation?.itemsSubtotalUsd ?? 0)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#68635B]">
                    International freight & payment fee breakdown calculated at checkout.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCheckout()}
                  className="w-full bg-[#171614] text-white hover:bg-[#2E2C28] py-4 text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                >
                  {t('cart.checkout')}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
