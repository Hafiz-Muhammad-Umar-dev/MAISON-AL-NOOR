import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';

const POPUP_STORAGE_KEY = 'maison_alnoor_promo_dismissed_at';

export const PromoPopupModal: React.FC = () => {
  const { settings, supportContacts, page } = useStore();
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!settings?.popup?.enabled || page === 'admin' || page === 'checkout') return;

    try {
      const last = Number(localStorage.getItem(POPUP_STORAGE_KEY) || '0');
      const cooldownMs = Math.max(1, settings.popup.cooldownDays) * 24 * 60 * 60 * 1000;
      if (last && Date.now() - last < cooldownMs) return;
    } catch {
      // ignore
    }

    // Require >= 12s dwell AND active user scroll intent (no immediate arrival popup)
    let scrolledEnough = false;
    let dwellComplete = false;
    let fired = false;

    const maybeTrigger = () => {
      if (!fired && scrolledEnough && dwellComplete) {
        fired = true;
        setVisible(true);
      }
    };

    const onScroll = () => {
      if (window.scrollY > 360) {
        scrolledEnough = true;
        maybeTrigger();
      }
    };

    const delayMs = Math.max(12, settings.popup.delaySeconds || 14) * 1000;
    const timer = window.setTimeout(() => {
      dwellComplete = true;
      maybeTrigger();
    }, delayMs);

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [settings?.popup?.enabled, settings?.popup?.delaySeconds, settings?.popup?.cooldownDays, page]);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(POPUP_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: { email },
      });
      setFeedback(res.message);
      setEmail('');
      window.setTimeout(dismiss, 1800);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  const primaryWa = supportContacts[0];
  const waHref = primaryWa
    ? `https://wa.me/${`${primaryWa.countryCode}${primaryWa.phoneNumber}`.replace(/[^\d]/g, '')}`
    : '#';

  return (
    <AnimatePresence>
      {visible && settings?.popup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismiss}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            className="relative bg-white max-w-2xl w-full grid grid-cols-1 md:grid-cols-2 border border-[#E6E1D8] shadow-2xl overflow-hidden"
          >
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close invitation"
              className="absolute top-4 right-4 z-10 bg-white/90 p-1.5 text-[#171614] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="hidden md:block bg-[#F2EFEA]">
              <img
                src={settings.popup.image}
                alt="Maison Al-Noor Private Atelier"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>

            <div className="p-8 flex flex-col justify-center">
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#8C7248] mb-2">
                Maison Al-Noor
              </p>
              <h3 className="font-editorial text-3xl text-[#171614] leading-tight">
                {settings.popup.heading}
              </h3>
              <p className="mt-3 text-xs text-[#68635B] leading-relaxed">
                {settings.popup.subtext}
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="w-full border border-[#DCD5C9] px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#8C7248]"
                />
                <button
                  type="submit"
                  className="w-full bg-[#171614] text-white hover:bg-[#2E2C28] py-3 text-xs font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer"
                >
                  Request Private Access
                </button>
              </form>
              {feedback && <p className="mt-2 text-xs text-[#2E5E3E]">{feedback}</p>}

              {primaryWa && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 pt-4 border-t border-[#E6E1D8] flex items-center justify-center gap-2 text-xs text-[#171614] hover:text-[#8C7248] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#8C7248]" />
                  <span>Speak directly with Dubai Concierge</span>
                </a>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
