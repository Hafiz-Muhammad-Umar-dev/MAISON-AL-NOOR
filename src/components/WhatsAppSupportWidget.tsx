import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const WhatsAppSupportWidget: React.FC = () => {
  const { supportContacts } = useStore();
  const [open, setOpen] = useState(false);

  if (supportContacts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="mb-3 w-80 sm:w-96 bg-white border border-[#E6E1D8] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#141311] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] tracking-[0.18em] uppercase text-[#C9B38C]">
                  WhatsApp Concierge
                </div>
                <div className="font-editorial text-xl">Direct Atelier Desk</div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close WhatsApp menu"
                className="text-white/70 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-[#F0ECE4] max-h-80 overflow-y-auto">
              {supportContacts.map((contact) => {
                const digits = `${contact.countryCode}${contact.phoneNumber}`.replace(/[^\d]/g, '');
                const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
                  `Hello ${contact.name} (${contact.department}), I would like assistance with Maison Al-Noor.`,
                )}`;
                return (
                  <a
                    key={contact.id}
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAF9F6] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#171614] truncate">
                        {contact.name}
                      </div>
                      <div className="text-xs text-[#8C7248] truncate">{contact.department}</div>
                      <div className="text-[11px] text-[#68635B] font-sku mt-0.5">
                        {contact.countryCode} {contact.phoneNumber} · {contact.availability}
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#68635B] shrink-0" />
                  </a>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="WhatsApp Concierge Support"
        className="bg-[#171614] hover:bg-[#2E2C28] text-white px-4 py-3 shadow-xl border border-[#A68A5B]/40 flex items-center gap-2.5 text-xs font-medium tracking-[0.1em] uppercase transition-colors cursor-pointer"
      >
        <MessageCircle className="w-4 h-4 text-[#C9B38C]" />
        <span className="hidden sm:inline">Concierge</span>
      </button>
    </div>
  );
};
