import React, { useEffect, useState } from 'react';
import { CheckCircle2, Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import type { CustomerUser, OrderRecord } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { CountrySelector } from '../components/CountryPhoneSelector.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

export const AccountPage: React.FC = () => {
  const {
    user,
    userToken,
    setAuthSession,
    logoutUser,
    countries,
    selectedCountry,
    wishlistIds,
    featuredProducts,
  } = useStore();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [acctTab, setAcctTab] = useState<'profile' | 'orders' | 'addresses' | 'wishlist'>('orders');

  // Auth form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState(selectedCountry.code);
  const [dialCode, setDialCode] = useState(selectedCountry.dialCode);
  const [phone, setPhone] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetPreview, setResetPreview] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  // Authenticated views
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  // New Address
  const [addrLabel, setAddrLabel] = useState('Boutique / Office');
  const [addrName, setAddrName] = useState(user?.fullName || '');
  const [addrCountry, setAddrCountry] = useState(selectedCountry.code);
  const [addrDial, setAddrDial] = useState(selectedCountry.dialCode);
  const [addrPhone, setAddrPhone] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  useEffect(() => {
    if (user) {
      setProfileName(user.fullName);
      setProfilePhone(user.phone);
      setAddrName(user.fullName);
    }
  }, [user]);

  useEffect(() => {
    if (!userToken) return;
    apiRequest<{ orders: OrderRecord[] }>('/api/account/orders', { token: userToken })
      .then((res) => setOrders(res.orders))
      .catch(() => {});
  }, [userToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await apiRequest<{ token: string; user: CustomerUser }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setAuthSession(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await apiRequest<{ token: string; user: CustomerUser }>('/api/auth/register', {
        method: 'POST',
        body: { email, password, fullName, countryCode, dialCode, phone },
      });
      setAuthSession(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMsg(null);
    try {
      const res = await apiRequest<{ message: string; resetCodePreview?: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: { email } },
      );
      setAuthMsg(res.message);
      if (res.resetCodePreview) setResetPreview(res.resetCodePreview);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send reset code.');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: { email, code: resetCode, newPassword },
      });
      setAuthMsg(res.message);
      setResetPreview(null);
      setAuthTab('login');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Password reset failed.');
    }
  };

  const handleVerifyEmail = async () => {
    if (!userToken) return;
    const res = await apiRequest<{ user: CustomerUser }>('/api/auth/verify-email', {
      method: 'POST',
      token: userToken,
    });
    setAuthSession(userToken, res.user);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToken) return;
    const res = await apiRequest<{ user: CustomerUser }>('/api/account/profile', {
      method: 'PUT',
      token: userToken,
      body: { fullName: profileName, phone: profilePhone },
    });
    setAuthSession(userToken, res.user);
    setProfileSaved('Profile updated.');
    window.setTimeout(() => setProfileSaved(null), 2500);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToken) return;
    const res = await apiRequest<{ user: CustomerUser }>('/api/account/addresses', {
      method: 'POST',
      token: userToken,
      body: {
        label: addrLabel,
        fullName: addrName,
        countryCode: addrCountry,
        dialCode: addrDial,
        phone: addrPhone,
        city: addrCity,
        addressLine1: addrLine1,
        postalCode: addrPostal,
      },
    });
    setAuthSession(userToken, res.user);
    setAddrCity('');
    setAddrLine1('');
    setAddrPostal('');
  };

  const handleDeleteAddress = async (id: string) => {
    if (!userToken) return;
    const res = await apiRequest<{ user: CustomerUser }>(`/api/account/addresses/${id}`, {
      method: 'DELETE',
      token: userToken,
    });
    setAuthSession(userToken, res.user);
  };

  const wishlistedProducts = featuredProducts.filter((p) => wishlistIds.includes(p.id));

  if (!user) {
    return (
      <div className="pt-[124px] pb-24 max-w-5xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Auth Form */}
          <div className="lg:col-span-6 bg-white border border-[#E6E1D8] p-8">
            <div className="flex gap-6 border-b border-[#E6E1D8] pb-4 mb-6 text-xs uppercase tracking-[0.14em]">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
                className={`cursor-pointer ${
                  authTab === 'login' ? 'text-[#171614] font-semibold' : 'text-[#68635B]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                }}
                className={`cursor-pointer ${
                  authTab === 'register' ? 'text-[#171614] font-semibold' : 'text-[#68635B]'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('forgot');
                  setAuthError(null);
                }}
                className={`cursor-pointer ${
                  authTab === 'forgot' ? 'text-[#171614] font-semibold' : 'text-[#68635B]'
                }`}
              >
                Reset Password
              </button>
            </div>

            {authTab === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <h1 className="font-editorial text-3xl text-[#171614]">Client Sign In</h1>
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                </div>
                {authError && <p className="text-xs text-[#9E2A2B]">{authError}</p>}
                {authMsg && <p className="text-xs text-[#2E5E3E]">{authMsg}</p>}
                <button
                  type="submit"
                  className="w-full bg-[#171614] text-white py-3.5 text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
                >
                  Sign In
                </button>
              </form>
            )}

            {authTab === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <h1 className="font-editorial text-3xl text-[#171614]">Register Client Account</h1>
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <CountrySelector
                  countries={countries}
                  value={countryCode}
                  onChange={(c) => {
                    setCountryCode(c.code);
                    setDialCode(c.dialCode);
                  }}
                  showDialCode
                  label="Country"
                />
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Phone ({dialCode})</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#68635B] mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                </div>
                {authError && <p className="text-xs text-[#9E2A2B]">{authError}</p>}
                <button
                  type="submit"
                  className="w-full bg-[#171614] text-white py-3.5 text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
                >
                  Create Account
                </button>
              </form>
            )}

            {authTab === 'forgot' && (
              <div className="space-y-5">
                <h1 className="font-editorial text-3xl text-[#171614]">Reset Password</h1>
                <form onSubmit={handleForgot} className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#68635B] mb-1">Account Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full border border-[#171614] py-3 text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer"
                  >
                    Issue Reset Code
                  </button>
                </form>
                {resetPreview && (
                  <div className="p-3 bg-[#FAF9F6] border border-[#E6E1D8] text-xs">
                    Reset Code: <strong className="font-sku">{resetPreview}</strong>
                  </div>
                )}
                <form onSubmit={handleReset} className="space-y-3 pt-4 border-t border-[#E6E1D8]">
                  <input
                    type="text"
                    required
                    placeholder="Enter Reset Code"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm font-sku"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="New Password (min 8 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full bg-[#171614] text-white py-3 text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>
                {authError && <p className="text-xs text-[#9E2A2B]">{authError}</p>}
                {authMsg && <p className="text-xs text-[#2E5E3E]">{authMsg}</p>}
              </div>
            )}
          </div>

          {/* Guest Saved Wishlist */}
          <div className="lg:col-span-6 space-y-5">
            <h2 className="font-editorial text-3xl text-[#171614]">
              Saved Wishlist ({wishlistedProducts.length})
            </h2>
            <p className="text-xs text-[#68635B]">
              Guest wishlists are saved locally on this device. Sign in or create an account to synchronize your curated shortlist across sessions and track international wholesale orders.
            </p>
            {wishlistedProducts.length === 0 ? (
              <div className="p-8 border border-[#E6E1D8] bg-white text-center text-xs text-[#68635B]">
                No saved pieces yet. Tap the heart icon on any design to save it here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {wishlistedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-[120px] pb-24 max-w-[1440px] mx-auto px-6 lg:px-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6E1D8] mb-8">
        <div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#8C7248] mb-1">
            Private Client Portal
          </p>
          <h1 className="font-editorial text-4xl text-[#171614]">{user.fullName}</h1>
          <div className="mt-1 flex items-center gap-3 text-xs text-[#68635B]">
            <span>{user.email}</span>
            <span>·</span>
            {user.emailVerified ? (
              <span className="text-[#2E5E3E] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void handleVerifyEmail()}
                className="text-[#8C7248] underline cursor-pointer"
              >
                Verify Email Now
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={logoutUser}
          className="inline-flex items-center gap-2 border border-[#E6E1D8] bg-white px-4 py-2 text-xs hover:border-[#171614] cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-[#E6E1D8] mb-8 text-xs uppercase tracking-[0.14em]">
        {(
          [
            ['orders', 'Orders', Package],
            ['wishlist', `Wishlist (${wishlistedProducts.length})`, Heart],
            ['addresses', 'Addresses', MapPin],
            ['profile', 'Profile Settings', User],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAcctTab(id)}
            className={`pb-3 inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              acctTab === id
                ? 'border-[#171614] text-[#171614] font-semibold'
                : 'border-transparent text-[#68635B] hover:text-[#171614]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {acctTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E6E1D8] p-10 text-center text-sm text-[#68635B]">
              You have not placed any orders under this account yet.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-[#E6E1D8] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F0ECE4]">
                  <div>
                    <div className="font-sku text-sm font-semibold text-[#171614]" translate="no">
                      #{order.orderNumber}
                    </div>
                    <div className="text-xs text-[#68635B] mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.totalPieces} pieces ·{' '}
                      {order.shippingZoneName} ({order.shippingMethod})
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums">
                      ${order.grandTotalUsd.toFixed(2)} USD ({order.currencySymbol}
                      {order.grandTotalCurrency})
                    </div>
                    <div className="text-xs text-[#8C7248] capitalize">
                      Order: {order.status.replace('_', ' ')} · Payment: {order.paymentStatus.replace('_', ' ')}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {order.items.map((it) => (
                    <div key={it.id} className="flex items-center gap-3">
                      <img
                        src={it.image}
                        alt={it.productName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-14 object-cover object-top bg-[#F2EFEA]"
                      />
                      <div>
                        <div className="font-medium text-[#171614]">
                          {it.productName} × {it.quantity}
                        </div>
                        <div className="text-[#68635B]">
                          Size {it.size} · {it.colorLabel} · {it.fabricLabel}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {acctTab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {wishlistedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {acctTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            {user.addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white border border-[#E6E1D8] p-5 flex items-start justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-[#171614]">{addr.label}</div>
                  <div>{addr.fullName}</div>
                  <div className="text-[#68635B]">
                    {addr.addressLine1}, {addr.city} {addr.postalCode} ({addr.countryCode})
                  </div>
                  <div className="font-sku text-[#68635B]">
                    {addr.dialCode} {addr.phone}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteAddress(addr.id)}
                  className="text-[#68635B] hover:text-[#9E2A2B] p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-6 bg-white border border-[#E6E1D8] p-6 space-y-4"
          >
            <h3 className="font-editorial text-2xl">Add International Address</h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Label (e.g. Riyadh Boutique)"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="border border-[#E6E1D8] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Recipient Full Name"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                className="border border-[#E6E1D8] px-3 py-2 text-xs"
              />
            </div>
            <CountrySelector
              countries={countries}
              value={addrCountry}
              onChange={(c) => {
                setAddrCountry(c.code);
                setAddrDial(c.dialCode);
              }}
              showDialCode
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="tel"
                placeholder={`Phone (${addrDial})`}
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                className="border border-[#E6E1D8] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="border border-[#E6E1D8] px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Street Address"
              value={addrLine1}
              onChange={(e) => setAddrLine1(e.target.value)}
              className="w-full border border-[#E6E1D8] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Postal Code"
              value={addrPostal}
              onChange={(e) => setAddrPostal(e.target.value)}
              className="w-full border border-[#E6E1D8] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="bg-[#171614] text-white px-6 py-3 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Save Address
            </button>
          </form>
        </div>
      )}

      {acctTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg bg-white border border-[#E6E1D8] p-6 space-y-4"
        >
          <h3 className="font-editorial text-2xl">Account Details</h3>
          <div>
            <label className="block text-xs text-[#68635B] mb-1">Full Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#68635B] mb-1">Phone ({user.dialCode})</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full border border-[#E6E1D8] px-3.5 py-2.5 text-sm"
            />
          </div>
          {profileSaved && <p className="text-xs text-[#2E5E3E]">{profileSaved}</p>}
          <button
            type="submit"
            className="bg-[#171614] text-white px-7 py-3 text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
};
