import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, formatPrice, navigate } = useStore();
  const [colorIdx, setColorIdx] = useState(0);

  if (!quickViewProduct) return null;

  const activeColor = quickViewProduct.colors[colorIdx] || quickViewProduct.colors[0];
  const img = activeColor?.image || quickViewProduct.images[0];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setQuickViewProduct(null)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="relative bg-white max-w-3xl w-full grid grid-cols-1 md:grid-cols-2 border border-[#E6E1D8] shadow-2xl overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setQuickViewProduct(null)}
            aria-label="Close quick view"
            className="absolute top-4 right-4 z-10 bg-white/90 p-1.5 text-[#171614] hover:text-[#8C7248] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="aspect-[3/4] md:aspect-auto bg-[#F2EFEA]">
            <img
              src={img}
              alt={quickViewProduct.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-[11px] text-[#68635B] font-sku mb-1" translate="no">
                {quickViewProduct.sku} · MOQ {quickViewProduct.moq} pcs · {quickViewProduct.weightKg} kg
              </div>
              <h3 className="font-editorial text-3xl text-[#171614] leading-tight">
                {quickViewProduct.name}
              </h3>
              <div className="mt-3 text-lg font-medium text-[#171614] tabular-nums">
                {formatPrice(quickViewProduct.basePriceUsd + (activeColor?.priceDeltaUsd || 0))}
              </div>
              <p className="mt-4 text-sm text-[#4D4942] leading-relaxed">
                {quickViewProduct.description}
              </p>

              <div className="mt-5">
                <div className="text-xs text-[#68635B] mb-2">
                  Color: <span className="text-[#171614] font-medium">{activeColor?.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  {quickViewProduct.colors.map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorIdx(idx)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        idx === colorIdx ? 'ring-2 ring-offset-2 ring-[#171614]' : 'border-black/20'
                      }`}
                      style={{ backgroundColor: c.hex || '#171614' }}
                      aria-label={c.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = quickViewProduct.id;
                  setQuickViewProduct(null);
                  navigate('product', { productId: id });
                }}
                className="w-full bg-[#171614] text-white hover:bg-[#2E2C28] py-3.5 text-xs font-semibold tracking-[0.15em] uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Select Sizes & Customize</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
