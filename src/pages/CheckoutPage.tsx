import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Printer,
  Truck,
  Wallet,
} from 'lucide-react';
import type { OrderRecord, PaymentMethod } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { CountrySelector } from '../components/CountryPhoneSelector.tsx';
import { apiRequest } from '../lib/api.ts';

export const CheckoutPage: React.FC = () => {
  const {
    settings,
    countries,
    selectedCountry,
    selectedCurrency,
    setCountryByCode,
    cartItems,
    cartValidation,
    shippingMethod,
    setShippingMethod,
    paymentMethod,
    setPaymentMethod,
    revalidateCart,
    clearCart,
    formatPrice,
    user,
    userToken,
    navigate,
    setMoqModal,
  } = useStore();

  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [countryCode, setCountryCode] = useState(defaultAddr?.countryCode || selectedCountry.code);
  const [dialCode, setDialCode] = useState(defaultAddr?.dialCode || selectedCountry.dialCode);
  const [phone, setPhone] = useState(defaultAddr?.phone || user?.phone || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateRegion, setStateRegion] = useState(defaultAddr?.state || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');
  const [addressLine1, setAddressLine1] = useState(defaultAddr?.addressLine1 || '');
  const [addressLine2, setAddressLine2] = useState(defaultAddr?.addressLine2 || '');
  const [notes, setNotes] = useState('');

  // Tokenized provider confirmation state (never stores raw card details on server)
  const [cardHolderName, setCardHolderName] = useState(user?.fullName || '');
  const [cardLast4Preview, setCardLast4Preview] = useState('');
  const [paypalAccountEmail, setPaypalAccountEmail] = useState(user?.email || '');
  const [feeAcknowledged, setFeeAcknowledged] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    void revalidateCart(countryCode);
  }, [countryCode, revalidateCart]);

  const handleCountryChange = (country: (typeof countries)[number]) => {
    setCountryCode(country.code);
    setDialCode(country.dialCode);
    setCountryByCode(country.code);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const latest = await revalidateCart(countryCode);
    if (!latest || latest.items.length === 0) {
      setError('Your shopping bag is empty.');
      return;
    }

    if (latest.moqViolations.length > 0) {
      const violation =
        latest.moqViolations.find((v) => v.type === 'cart') || latest.moqViolations[0];
      setMoqModal(violation);
      return;
    }

    if ((paymentMethod === 'paypal' || paymentMethod === 'card') && latest.paymentFeePercent > 0 && !feeAcknowledged) {
      setError(
        `Please review and acknowledge the ${latest.paymentFeePercent}% payment processing fee before confirming.`,
      );
      return;
    }

    let paymentToken: string | undefined;
    if (paymentMethod === 'card') {
      if (!cardHolderName.trim()) {
        setError('Please enter the cardholder name for payment authorization.');
        return;
      }
      // Simulated gateway tokenization — raw card digits are never transmitted to backend
      paymentToken = `tok_card_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    } else if (paymentMethod === 'paypal') {
      if (!paypalAccountEmail.trim()) {
        setError('Please enter your PayPal account email to authorize.');
        return;
      }
      paymentToken = `tok_paypal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        token: userToken,
        body: {
          items: cartItems,
          customerEmail,
          customerName,
          shippingAddress: {
            id: defaultAddr?.id || 'checkout-addr',
            label: 'Checkout Address',
            fullName: customerName,
            countryCode,
            dialCode,
            phone,
            city,
            state: stateRegion,
            postalCode,
            addressLine1,
            addressLine2,
          },
          shippingMethod,
          paymentMethod,
          currencyCode: selectedCurrency.code,
          paymentToken,
          notes,
        },
      });
      setConfirmedOrder(res.order);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="pt-[124px] pb-24 max-w-3xl mx-auto px-6">
        <div className="bg-white border border-[#E6E1D8] p-8 sm:p-12">
          <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#E6E1D8]">
            <div>
              <div className="inline-flex items-center gap-2 text-xs text-[#2E5E3E] font-medium mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {confirmedOrder.paymentMethod === 'bank_transfer'
                    ? 'Order Reserved — Awaiting Bank Wire'
                    : 'Payment Verified — Order Confirmed'}
                </span>
              </div>
              <h1 className="font-editorial text-4xl text-[#171614]">
                Thank You, {confirmedOrder.customerName}
              </h1>
              <p className="mt-1 text-xs text-[#68635B]">
                Order{' '}
                <span className="font-sku font-medium text-[#171614]" translate="no">
                  #{confirmedOrder.orderNumber}
                </span>{' '}
                · Reference:{' '}
                <span className="font-sku" translate="no">
                  {confirmedOrder.paymentReference}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E6E1D8] text-xs hover:border-[#171614] cursor-pointer print:hidden"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
          </div>

          {confirmedOrder.paymentMethod === 'bank_transfer' && settings?.bankDetails && (
            <div className="my-6 p-5 bg-[#FAF9F6] border border-[#DCD5C9] text-xs space-y-1.5">
              <div className="font-semibold uppercase tracking-[0.12em] text-[#8C7248] mb-2">
                International SWIFT Bank Transfer Instructions (0% Fee)
              </div>
              <div>
                <strong>Bank:</strong> {settings.bankDetails.bankName} ({settings.bankDetails.branch})
              </div>
              <div>
                <strong>Beneficiary:</strong> {settings.bankDetails.accountName}
              </div>
              <div>
                <strong>IBAN:</strong>{' '}
                <span className="font-sku" translate="no">
                  {settings.bankDetails.iban}
                </span>
              </div>
              <div>
                <strong>SWIFT / BIC:</strong>{' '}
                <span className="font-sku" translate="no">
                  {settings.bankDetails.swift}
                </span>
              </div>
              <div>
                <strong>Wire Reference:</strong>{' '}
                <span className="font-sku font-semibold" translate="no">
                  {confirmedOrder.orderNumber}
                </span>
              </div>
            </div>
          )}

          {/* Items Summary */}
          <div className="my-6 divide-y divide-[#F0ECE4]">
            {confirmedOrder.items.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-medium text-[#171614]">
                    {item.productName} × {item.quantity}
                  </div>
                  <div className="text-[#68635B] mt-0.5">
                    <span className="font-sku" translate="no">
                      {item.sku}
                    </span>{' '}
                    · Size {item.size} · {item.colorLabel} · {item.fabricLabel}
                  </div>
                </div>
                <div className="font-medium tabular-nums">
                  ${item.lineTotalUsd.toFixed(2)} USD
                </div>
              </div>
            ))}
          </div>

          {/* Financial Breakdown */}
          <div className="pt-4 border-t border-[#E6E1D8] space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-[#68635B]">
              <span>Items Subtotal ({confirmedOrder.totalPieces} pcs · {confirmedOrder.totalWeightKg} kg)</span>
              <span>${confirmedOrder.itemsSubtotalUsd.toFixed(2)} USD</span>
            </div>
            <div className="flex justify-between text-[#68635B]">
              <span>
                Shipping ({confirmedOrder.shippingZoneName} · {confirmedOrder.shippingMethod})
              </span>
              <span>${confirmedOrder.shippingCostUsd.toFixed(2)} USD</span>
            </div>
            <div className="flex justify-between text-[#68635B]">
              <span>Payment Fee ({confirmedOrder.paymentFeePercent}%)</span>
              <span>${confirmedOrder.paymentFeeUsd.toFixed(2)} USD</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#171614] pt-2 border-t border-[#E6E1D8]">
              <span>Grand Total</span>
              <span>
                ${confirmedOrder.grandTotalUsd.toFixed(2)} USD ({confirmedOrder.currencySymbol}
                {confirmedOrder.grandTotalCurrency.toLocaleString()})
              </span>
            </div>
            <div className="text-[11px] text-[#68635B]">
              Exchange rate snapshot locked: 1 USD = {confirmedOrder.exchangeRateSnapshot}{' '}
              {confirmedOrder.currencyCode}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 print:hidden">
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className="bg-[#171614] text-white px-7 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              Continue Shopping
            </button>
            {user && (
              <button
                type="button"
                onClick={() => navigate('account')}
                className="border border-[#171614] px-7 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                View Order History
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const v = cartValidation;

  return (
    <div className="pt-[116px] pb-24 max-w-[1440px] mx-auto px-6 lg:px-12">
      <div className="mb-10 pb-6 border-b border-[#E6E1D8] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-1">
            International Atelier Checkout
          </p>
          <h1 className="font-editorial text-4xl lg:text-5xl text-[#171614]">
            Shipping & Settlement
          </h1>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => navigate('account')}
            className="text-xs text-[#8C7248] underline underline-offset-4 cursor-pointer self-start sm:self-auto"
          >
            Returning client? Sign in to use saved addresses
          </button>
        )}
      </div>

      {/* MOQ Blocking Banner */}
      {v && v.moqViolations.length > 0 && (
        <div className="mb-8 p-5 bg-[#FFF8EE] border border-[#E7C99B] text-sm text-[#7D4B16] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {v.moqViolations.map((m, i) => (
              <div key={i}>
                <strong>Minimum Order Quantity: {m.required} Pieces.</strong>{' '}
                {m.type === 'cart'
                  ? `Please add ${m.missing} more piece${m.missing === 1 ? '' : 's'} to complete your order.`
                  : `${m.productName} requires ${m.missing} more piece${m.missing === 1 ? '' : 's'}.`}
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* LEFT: ADDRESS, SHIPPING ENGINE & PAYMENT */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Customer & Shipping Address */}
          <section className="bg-white border border-[#E6E1D8] p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-2xl text-[#171614]">
              01. Recipient & International Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#68635B] mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#68635B] mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CountrySelector
                countries={countries}
                value={countryCode}
                onChange={handleCountryChange}
                showDialCode
                label="Destination Country *"
              />
              <div>
                <label className="block text-xs text-[#68635B] mb-1.5">
                  Phone Number ({dialCode}) *
                </label>
                <div className="flex">
                  <span className="px-3 py-2.5 bg-[#FAF9F6] border border-r-0 border-[#E6E1D8] text-xs font-sku text-[#68635B] flex items-center">
                    {dialCode}
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="50 123 4567"
                    className="flex-1 border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#68635B] mb-1.5">Street Address *</label>
              <input
                type="text"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Building, street, showroom or suite"
                className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#68635B] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#68635B] mb-1.5">State / Emirate</label>
                <input
                  type="text"
                  value={stateRegion}
                  onChange={(e) => setStateRegion(e.target.value)}
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#68635B] mb-1.5">Postal Code</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#68635B] mb-1.5">
                Tailoring or Customs Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Boutique packaging requests, HS code preferences, or length notes"
                className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8C7248]"
              />
            </div>
          </section>

          {/* 2. International Shipping Method */}
          <section className="bg-white border border-[#E6E1D8] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#171614]">
                02. International Freight Engine
              </h2>
              {v?.shippingQuote && (
                <span className="text-xs text-[#68635B] tabular-nums">
                  {v.shippingQuote.zoneName} · {v.shippingQuote.totalWeightKg} kg
                </span>
              )}
            </div>

            {v?.shippingQuote ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {v.shippingQuote.standardEnabled && (
                  <button
                    type="button"
                    onClick={() => setShippingMethod('standard')}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      shippingMethod === 'standard'
                        ? 'border-[#171614] bg-[#FAF9F6]'
                        : 'border-[#E6E1D8] hover:border-[#8C7248]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-[#171614] flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#8C7248]" />
                        Standard Air
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatPrice(v.shippingQuote.standardUsd)}
                      </span>
                    </div>
                    <div className="text-xs text-[#68635B]">
                      Est. {v.shippingQuote.standardDays}
                    </div>
                  </button>
                )}

                {v.shippingQuote.expressEnabled && (
                  <button
                    type="button"
                    onClick={() => setShippingMethod('express')}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      shippingMethod === 'express'
                        ? 'border-[#171614] bg-[#FAF9F6]'
                        : 'border-[#E6E1D8] hover:border-[#8C7248]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-[#171614] flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#8C7248]" />
                        Express Priority DHL
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatPrice(v.shippingQuote.expressUsd)}
                      </span>
                    </div>
                    <div className="text-xs text-[#68635B]">
                      Est. {v.shippingQuote.expressDays}
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#68635B]">
                Add items and choose a destination country to calculate weight-based shipping.
              </p>
            )}
          </section>

          {/* 3. Payment Method & Transparent 8% Fee Breakdown */}
          <section className="bg-white border border-[#E6E1D8] p-6 sm:p-8 space-y-5">
            <h2 className="font-editorial text-2xl text-[#171614]">
              03. Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'bank_transfer' as PaymentMethod,
                    label: 'Bank Transfer',
                    sub: '0% Processing Fee',
                    icon: Building2,
                  },
                  {
                    id: 'paypal' as PaymentMethod,
                    label: 'PayPal',
                    sub: `+${settings?.paymentFeePercent ?? 8}% Gateway Fee`,
                    icon: Wallet,
                  },
                  {
                    id: 'card' as PaymentMethod,
                    label: 'Credit / Debit Card',
                    sub: `+${settings?.paymentFeePercent ?? 8}% Gateway Fee`,
                    icon: CreditCard,
                  },
                ]
              ).map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#171614] bg-[#FAF9F6]'
                        : 'border-[#E6E1D8] hover:border-[#8C7248]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#8C7248] mb-2" />
                    <div className="text-xs font-semibold text-[#171614]">{m.label}</div>
                    <div className="text-[11px] text-[#68635B] mt-0.5">{m.sub}</div>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'bank_transfer' && settings?.bankDetails && (
              <div className="p-4 bg-[#FAF9F6] border border-[#E6E1D8] text-xs space-y-1 text-[#4D4942]">
                <div className="font-semibold text-[#171614]">
                  Direct International Wire Transfer — Zero Payment Fee
                </div>
                <div>
                  Bank: {settings.bankDetails.bankName} · IBAN:{' '}
                  <span className="font-sku" translate="no">
                    {settings.bankDetails.iban}
                  </span>
                </div>
                <div>
                  SWIFT:{' '}
                  <span className="font-sku" translate="no">
                    {settings.bankDetails.swift}
                  </span>{' '}
                  · Your order confirmation will include your unique wire reference.
                </div>
              </div>
            )}

            {paymentMethod === 'paypal' && (
              <div className="p-4 bg-[#FAF9F6] border border-[#E6E1D8] space-y-3 text-xs">
                <p className="text-[#4D4942]">
                  PayPal settlements are authorized through PayPal’s tokenized checkout and include a transparent {settings?.paymentFeePercent ?? 8}% payment processing surcharge on items + shipping.
                </p>
                <div>
                  <label className="block text-[#68635B] mb-1">PayPal Account Email *</label>
                  <input
                    type="email"
                    required
                    value={paypalAccountEmail}
                    onChange={(e) => setPaypalAccountEmail(e.target.value)}
                    placeholder="buyer@company.com"
                    className="w-full bg-white border border-[#E6E1D8] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="p-4 bg-[#FAF9F6] border border-[#E6E1D8] space-y-3 text-xs">
                <div className="flex items-center gap-2 text-[#4D4942]">
                  <Lock className="w-3.5 h-3.5 text-[#8C7248]" />
                  <span>
                    Tokenized Card Authorization — Maison Al-Noor never stores card numbers on its servers.
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#68635B] mb-1">Cardholder Name *</label>
                    <input
                      type="text"
                      required
                      value={cardHolderName}
                      onChange={(e) => setCardHolderName(e.target.value)}
                      className="w-full bg-white border border-[#E6E1D8] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#68635B] mb-1">Card Label (Last 4 Digits Only)</label>
                    <input
                      type="text"
                      maxLength={4}
                      value={cardLast4Preview}
                      onChange={(e) => setCardLast4Preview(e.target.value.replace(/\D/g, ''))}
                      placeholder="4242"
                      className="w-full bg-white border border-[#E6E1D8] px-3 py-2 text-xs font-sku"
                    />
                  </div>
                </div>
              </div>
            )}

            {(paymentMethod === 'paypal' || paymentMethod === 'card') && (v?.paymentFeePercent || 0) > 0 && (
              <label className="flex items-start gap-2.5 text-xs text-[#4D4942] cursor-pointer">
                <input
                  type="checkbox"
                  checked={feeAcknowledged}
                  onChange={(e) => setFeeAcknowledged(e.target.checked)}
                  className="mt-0.5 accent-[#171614]"
                />
                <span>
                  I acknowledge the transparent {v?.paymentFeePercent}% payment processing fee ({formatPrice(v?.paymentFeeUsd || 0)}) displayed in the order summary below. (Choose Bank Transfer for 0% surcharge.)
                </span>
              </label>
            )}
          </section>
        </div>

        {/* RIGHT: SERVER-AUTHORITATIVE ORDER SUMMARY */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 bg-white border border-[#E6E1D8] p-6 sm:p-8 space-y-5">
          <h2 className="font-editorial text-2xl text-[#171614] pb-4 border-b border-[#E6E1D8]">
            Order Summary
          </h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {v?.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 text-xs">
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={item.image}
                    alt={item.productName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-16 object-cover object-top bg-[#F2EFEA] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-medium text-[#171614] truncate">{item.productName}</div>
                    <div className="text-[#68635B] mt-0.5">
                      Size {item.size} × {item.quantity} · {item.colorLabel}
                    </div>
                    <div className="text-[11px] text-[#68635B] truncate">
                      {item.fabricLabel} · {item.designLabel}
                    </div>
                  </div>
                </div>
                <span className="font-medium tabular-nums shrink-0">
                  {formatPrice(item.lineTotalUsd)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E6E1D8] space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between text-[#68635B]">
              <span>Items ({v?.totalPieces ?? 0} pieces · {v?.totalWeightKg ?? 0} kg)</span>
              <span>{formatPrice(v?.itemsSubtotalUsd ?? 0)}</span>
            </div>
            <div className="flex justify-between text-[#68635B]">
              <span>International Shipping ({shippingMethod})</span>
              <span>{formatPrice(v?.selectedShippingUsd ?? 0)}</span>
            </div>
            <div className="flex justify-between text-[#171614] font-medium pt-2 border-t border-[#F0ECE4]">
              <span>Subtotal</span>
              <span>{formatPrice(v?.subtotalBeforeFeeUsd ?? 0)}</span>
            </div>
            <div className="flex justify-between text-[#68635B]">
              <span>
                Payment Fee ({v?.paymentFeePercent ?? 0}%)
              </span>
              <span>{formatPrice(v?.paymentFeeUsd ?? 0)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#171614] pt-3 border-t border-[#E6E1D8]">
              <span>Grand Total</span>
              <span>{formatPrice(v?.grandTotalUsd ?? 0)}</span>
            </div>
            <div className="text-[11px] text-[#68635B]">
              Authoritative USD settlement: ${(v?.grandTotalUsd ?? 0).toFixed(2)} USD · Display currency:{' '}
              {selectedCurrency.code} (rate snapshot saved with order)
            </div>
          </div>

          {error && (
            <div className="p-3 bg-[#FDF2F2] border border-[#EBC4C4] text-xs text-[#9E2A2B]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !v || v.items.length === 0}
            className="w-full bg-[#171614] text-white hover:bg-[#2E2C28] disabled:opacity-45 py-4 text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
          >
            {submitting
              ? 'Verifying & Confirming...'
              : paymentMethod === 'bank_transfer'
                ? 'Confirm Wholesale / Retail Order'
                : `Authorize & Pay ${formatPrice(v?.grandTotalUsd ?? 0)}`}
          </button>
        </aside>
      </form>
    </div>
  );
};
