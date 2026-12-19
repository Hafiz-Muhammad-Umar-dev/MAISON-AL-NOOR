import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const MoqModal: React.FC = () => {
  const { moqModal, setMoqModal, setCartDrawerOpen, navigate, t } = useStore();

  return (
    <AnimatePresence>
      {moqModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMoqModal(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-white max-w-md w-full p-8 border border-[#E6E1D8] shadow-2xl text-center"
          >
            <button
              type="button"
              onClick={() => setMoqModal(null)}
              aria-label="Close minimum order notice"
              className="absolute top-5 right-5 text-[#68635B] hover:text-[#171614] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 mx-auto mb-4 bg-[#FAF9F6] border border-[#E6E1D8] flex items-center justify-center text-[#8C7248]">
              <AlertCircle className="w-6 h-6" />
            </div>

            <p className="text-[11px] tracking-[0.18em] uppercase text-[#8C7248] mb-1">
              {moqModal.type === 'cart' ? 'Wholesale Cart Requirement' : 'Atelier Design Requirement'}
            </p>

            <h3 className="font-editorial text-3xl text-[#171614]">
              Minimum Order Quantity: {moqModal.required} Pieces
            </h3>

            {moqModal.productName && (
              <p className="mt-1 text-xs text-[#68635B]">{moqModal.productName}</p>
            )}

            <p className="mt-4 text-sm text-[#4D4942] leading-relaxed">
              {moqModal.type === 'cart'
                ? `Please add ${moqModal.missing} more piece${moqModal.missing === 1 ? '' : 's'} to complete your order.`
                : `You need to add ${moqModal.missing} more piece${moqModal.missing === 1 ? '' : 's'} to continue.`}
            </p>

            <div className="mt-5 py-3 px-4 bg-[#FAF9F6] border border-[#E6E1D8] flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#68635B]">Selected: {moqModal.current} pcs</span>
              <span className="font-semibold text-[#171614]">Required: {moqModal.required} pcs</span>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const isCart = moqModal.type === 'cart';
                  setMoqModal(null);
                  if (isCart) {
                    setCartDrawerOpen(false);
                    navigate('shop', { category: 'all' });
                  }
                }}
                className="w-full bg-[#171614] text-white hover:bg-[#2E2C28] py-3.5 text-xs font-semibold tracking-[0.15em] uppercase transition-colors cursor-pointer"
              >
                {t('moq.continueShopping')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
