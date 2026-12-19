import React, { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';

type PolicyKey = 'shipping' | 'returns' | 'privacy' | 'terms';

const POLICIES: Record<PolicyKey, { title: string; body: string[] }> = {
  shipping: {
    title: 'International Shipping & Duties',
    body: [
      'Maison Al-Noor dispatches retail and wholesale parcels from our Dubai Design District atelier via DHL Express and Aramex Priority to over 24 countries worldwide.',
      'Shipping rates are calculated dynamically according to destination shipping zone and total parcel weight (0.5 kg to 20+ kg wholesale cartons). Both Standard and Express services are available at checkout.',
      'Wholesale shipments include commercial invoices, HS textile codes, and certificate-of-origin documentation where requested.',
    ],
  },
  returns: {
    title: 'Returns, Exchanges & Wholesale Claims',
    body: [
      'Ready-to-ship retail garments may be returned unworn with original atelier seals within 14 days of delivery.',
      'Bespoke customized pieces and bulk wholesale allocations undergo a three-point atelier quality inspection prior to dispatch. Any transit discrepancy must be reported within 72 hours of receipt.',
      'Approved refunds are credited to the original payment method within 7 business days.',
    ],
  },
  privacy: {
    title: 'Privacy & Data Stewardship',
    body: [
      'We collect only the customer details necessary to fulfill international orders, calculate customs logistics, and deliver requested lookbook dispatches.',
      'Payment card numbers are never stored on Maison Al-Noor servers. All card and PayPal authorizations are tokenized through verified payment providers.',
    ],
  },
  terms: {
    title: 'Terms & Conditions of Sale',
    body: [
      'All orders are subject to product-level and cart-level Minimum Order Quantity (MOQ) policies verified by our server prior to order confirmation.',
      'Orders settled via PayPal or Credit/Debit Card include a clearly itemized processing surcharge where enabled by store settings. Direct Bank Transfers carry zero payment surcharge.',
    ],
  },
};

export const Footer: React.FC = () => {
  const { settings, categories, navigate, t } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: { email },
      });
      setStatus(res.message);
      setEmail('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <>
      <footer className="bg-[#141311] text-[#EAE4DA] border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-16 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-white/10">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="font-editorial text-2xl font-semibold tracking-[0.18em] text-white">
                {settings?.brandName || 'MAISON AL-NOOR'}
              </div>
              <p className="text-sm text-[#B3ACA1] leading-relaxed max-w-sm">
                Independent Dubai couture house crafting architectural abayas, silk jalabiyas, evening dresses, and tailored co-ord sets for private clients and international luxury boutiques.
              </p>
              <div className="text-xs text-[#8E877D] space-y-1 pt-2">
                <div>Dubai Design District (d3), Building 4 · UAE</div>
                <div>{settings?.supportEmail || 'concierge@maisonalnoor.com'}</div>
              </div>
            </div>

            {/* Shop Categories */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#C9B38C]">
                Collections
              </h3>
              <ul className="space-y-2.5 text-sm text-[#C7C0B5]">
                {categories.map((cat) => (
                  <li key={cat.slug}>
                    <button
                      type="button"
                      onClick={() => navigate('shop', { category: cat.slug })}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Client Care */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#C9B38C]">
                Client Care & Policies
              </h3>
              <ul className="space-y-2.5 text-sm text-[#C7C0B5]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('about')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    About the Maison
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('contact')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Contact & Wholesale Desk
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('shipping')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Shipping Information
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('returns')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Returns & Refunds
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('privacy')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActivePolicy('terms')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="hover:text-white transition-colors text-[#C9B38C] cursor-pointer"
                  >
                    Atelier Admin Portal
                  </button>
                </li>
              </ul>
            </div>

            {/* Newsletter & Social */}
            <div className="lg:col-span-3 space-y-4">
              <h3 className="font-sans text-xs font-semibold tracking-[0.14em] uppercase text-[#C9B38C]">
                Private List
              </h3>
              <p className="text-sm text-[#B3ACA1] leading-relaxed">
                Seasonal lookbooks, Dubai trunk shows, and priority wholesale booking windows.
              </p>
              <form onSubmit={handleSubscribe} className="flex border-b border-white/30 focus-within:border-[#C9B38C] transition-colors pb-1">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('newsletter.placeholder')}
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-[#8E877D] focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  aria-label="Subscribe"
                  className="px-2 text-[#C9B38C] hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
              {status && <p className="text-xs text-[#C9B38C]">{status}</p>}

              <div className="pt-3 flex items-center gap-5 text-xs text-[#B3ACA1]">
                {settings?.socialLinks &&
                  Object.entries(settings.socialLinks).map(([platform, url]) => (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="capitalize hover:text-white transition-colors"
                    >
                      {platform}
                    </a>
                  ))}
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E877D]">
            <div>
              © {new Date().getFullYear()} {settings?.brandName || 'Maison Al-Noor'}. All rights reserved.
            </div>
            <div className="flex items-center gap-4 font-sku tracking-wider text-[11px] text-[#B3ACA1]">
              <span>VISA</span>
              <span>·</span>
              <span>MASTERCARD</span>
              <span>·</span>
              <span>PAYPAL</span>
              <span>·</span>
              <span>SWIFT WIRE</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Policy Modal */}
      {activePolicy && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full p-8 border border-[#E6E1D8] shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActivePolicy(null)}
              aria-label="Close policy"
              className="absolute top-5 right-5 text-[#68635B] hover:text-[#171614] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-3xl text-[#171614] mb-4">
              {POLICIES[activePolicy].title}
            </h3>
            <div className="space-y-3 text-sm text-[#4D4942] leading-relaxed">
              {POLICIES[activePolicy].body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
