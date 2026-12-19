import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { CountrySelector } from '../components/CountryPhoneSelector.tsx';
import { apiRequest } from '../lib/api.ts';

export const ContactPage: React.FC = () => {
  const { settings, countries, selectedCountry, supportContacts } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState(selectedCountry.code);
  const [dialCode, setDialCode] = useState(selectedCountry.dialCode);
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Wholesale Allocation Inquiry');
  const [message, setMessage] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await apiRequest<{ submissionId: string }>('/api/contact', {
        method: 'POST',
        body: { name, email, countryCode, dialCode, phone, subject, message },
      });
      setSubmittedId(res.submissionId);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-[120px] pb-24 max-w-[1440px] mx-auto px-6 lg:px-12">
      <div className="max-w-2xl mb-12">
        <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-2">
          Global Concierge & Wholesale Desk
        </p>
        <h1 className="font-editorial text-5xl text-[#171614]">Contact Maison Al-Noor</h1>
        <p className="mt-3 text-sm text-[#68635B] leading-relaxed">
          Reach our Dubai atelier for private bespoke measurements, international boutique partnerships, or bulk wholesale allocations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E6E1D8] p-7 sm:p-10 space-y-5"
        >
          {submittedId && (
            <div className="p-4 bg-[#F1F8F3] border border-[#C3DFCB] text-xs text-[#2E5E3E] flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Your inquiry has been received by our concierge desk (Ref:{' '}
                <strong className="font-sku">{submittedId}</strong>). We respond within 1 business day.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#68635B] mb-1.5">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#68635B] mb-1.5">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CountrySelector
              countries={countries}
              value={countryCode}
              onChange={(c) => {
                setCountryCode(c.code);
                setDialCode(c.dialCode);
              }}
              showDialCode
              label="Country *"
            />
            <div>
              <label className="block text-xs text-[#68635B] mb-1.5">
                Phone Number ({dialCode})
              </label>
              <div className="flex">
                <span className="px-3 py-2.5 bg-[#FAF9F6] border border-r-0 border-[#E6E1D8] text-xs font-sku text-[#68635B] flex items-center">
                  {dialCode}
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#68635B] mb-1.5">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#68635B] mb-1.5">Message *</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share target quantities, destination country, or custom design requirements..."
              className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
            />
          </div>

          {error && <p className="text-xs text-[#9E2A2B]">{error}</p>}

          <button
            type="submit"
            disabled={sending}
            className="bg-[#171614] text-white hover:bg-[#2E2C28] px-8 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
          >
            {sending ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>

        {/* Direct Desks */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#F2EFEA] border border-[#E6E1D8] p-7 space-y-4">
            <h2 className="font-editorial text-2xl text-[#171614]">Flagship Atelier</h2>
            <div className="flex items-start gap-3 text-sm text-[#4D4942]">
              <MapPin className="w-4 h-4 text-[#8C7248] mt-0.5 shrink-0" />
              <span>Building 4, Dubai Design District (d3), Dubai, United Arab Emirates</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-[#4D4942]">
              <Mail className="w-4 h-4 text-[#8C7248] shrink-0" />
              <span>{settings?.supportEmail || 'concierge@maisonalnoor.com'}</span>
            </div>
          </div>

          <div className="bg-white border border-[#E6E1D8] p-7 space-y-4">
            <h2 className="font-editorial text-2xl text-[#171614]">Direct WhatsApp Desks</h2>
            <div className="divide-y divide-[#F0ECE4]">
              {supportContacts.map((c) => {
                const digits = `${c.countryCode}${c.phoneNumber}`.replace(/[^\d]/g, '');
                return (
                  <a
                    key={c.id}
                    href={`https://wa.me/${digits}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 flex items-center justify-between gap-3 hover:text-[#8C7248] transition-colors"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#171614]">{c.department}</div>
                      <div className="text-xs text-[#68635B]">
                        {c.name} ·{' '}
                        <span className="font-sku">
                          {c.countryCode} {c.phoneNumber}
                        </span>
                      </div>
                    </div>
                    <MessageCircle className="w-4 h-4 text-[#8C7248] shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
