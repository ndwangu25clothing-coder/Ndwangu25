import React, { useEffect, useState } from 'react';
import { Award, Check, Gift, LogOut, MapPin, Package, Sparkles, Tag, User, Users } from 'lucide-react';
import type { CustomerUser, Product, ScreenId, SouthAfricanProvince } from '../types';
import {
  LOYALTY_REWARD_TIERS,
  SA_PROVINCES,
  formatDateZA,
  formatZAR,
  getLoyaltyProgress,
} from '../utils/format';
import { TricoloreBar } from '../components/BrandMark';
import { GoogleContactsModal } from '../components/GoogleContactsModal';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import type { extractDeliveryFromPerson } from '../utils/googleContacts';

interface ProfileScreenProps {
  user: CustomerUser | null;
  authToken: string | null;
  wishlist: string[];
  products: Product[];
  googleToken: string | null;
  googleEmail: string | null;
  googleConnecting: boolean;
  googleAuthError: string | null;
  onConnectGoogle: () => Promise<void>;
  onDisconnectGoogle: () => Promise<void>;
  onGoogleTokenExpired: () => void;
  onProfileUpdated: (user: CustomerUser) => void;
  onApplyRewardCode: (code: string) => void;
  onLogout: () => void;
  onSelectProduct: (product: Product) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  authToken,
  wishlist,
  products,
  googleToken,
  googleEmail,
  googleConnecting,
  googleAuthError,
  onConnectGoogle,
  onDisconnectGoogle,
  onGoogleTokenExpired,
  onProfileUpdated,
  onApplyRewardCode,
  onLogout,
  onSelectProduct,
  onNavigate,
}) => {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [province, setProvince] = useState<SouthAfricanProvince>(user?.province || 'Gauteng');
  const [city, setCity] = useState(user?.city || '');
  const [street, setStreet] = useState(user?.street || '');
  const [suburb, setSuburb] = useState(user?.suburb || '');
  const [postalCode, setPostalCode] = useState(user?.postalCode || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [redeemingTierId, setRedeemingTierId] = useState<string | null>(null);
  const [loyaltyMessage, setLoyaltyMessage] = useState<string | null>(null);
  const [loyaltyError, setLoyaltyError] = useState<string | null>(null);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      setProvince(user.province || 'Gauteng');
      setCity(user.city || '');
      setStreet(user.street || '');
      setSuburb(user.suburb || '');
      setPostalCode(user.postalCode || '');
    }
  }, [user]);

  // Refresh latest Kotini Points balance & history from server on mount
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    const refreshProfile = async () => {
      try {
        const res = await fetch('/api/profile', {
          headers: { Authorization: `Bearer ${authToken}` },
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data.user && !cancelled) {
          onProfileUpdated(data.user);
        }
      } catch {
        // Ignore transient network errors
      }
    };
    refreshProfile();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  if (!user || !authToken) {
    return (
      <div className="max-w-xl mx-auto space-y-5">
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-full bg-zinc-100 flex items-center justify-center text-[#0A0A0B]">
            <User className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0A0A0B]">Customer Profile</h1>
          <p className="text-sm text-zinc-600">
            Sign in or register to save your South African delivery address, manage your wishlist, and track your Kotini Points rewards.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#008C45] transition-colors"
            >
              Customer Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="min-h-[48px] px-6 py-3 rounded-xl border border-zinc-200 bg-white text-[#0A0A0B] text-sm font-semibold hover:border-[#0A0A0B]"
            >
              Customer Registration
            </button>
          </div>
          <div className="pt-4 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-zinc-500 hover:text-[#0A0A0B]"
            >
              Store Admin Dashboard
            </button>
          </div>
        </div>

        {/* Google Contacts Sync Card */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#008C45]">
                <Users className="w-4 h-4" />
                <span>GOOGLE CONTACTS INTEGRATION</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0A0A0B]">
                {googleToken ? 'Google Contacts Connected' : 'Connect Google Contacts'}
              </h2>
              <p className="text-xs text-zinc-600 leading-relaxed">
                {googleToken
                  ? `Signed in as ${googleEmail || 'your Google account'}. Browse, search, edit, or manage your saved delivery contacts.`
                  : 'Connect your Google account to manage your contacts and autofill South African delivery details at checkout.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {googleToken ? (
              <button
                type="button"
                onClick={() => setContactsModalOpen(true)}
                className="min-h-[44px] px-5 py-2.5 inline-flex items-center gap-2 rounded-xl bg-[#008C45] text-white text-xs font-semibold hover:bg-[#007338] transition-colors"
              >
                <Users className="w-4 h-4" />
                <span>Open Google Contacts Book</span>
              </button>
            ) : (
              <GoogleSignInButton
                onClick={onConnectGoogle}
                disabled={googleConnecting}
                label={googleConnecting ? 'Connecting...' : 'Sign in with Google'}
              />
            )}
          </div>
          {googleAuthError && (
            <p className="text-xs text-[#CD212A]">{googleAuthError}</p>
          )}
        </div>

        {/* Kotini Points Program Preview */}
        <div className="bg-[#0A0A0B] text-white rounded-2xl p-6 space-y-3 border border-zinc-800">
          <TricoloreBar className="h-1 w-14" />
          <div className="flex items-center gap-2 text-xs font-semibold text-[#008C45]">
            <Award className="w-4 h-4" />
            <span>KOTINI POINTS LOYALTY</span>
          </div>
          <h2 className="font-display text-2xl font-bold">Earn Points on Every Kotini Drop</h2>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Receive 25 Welcome Kotini Points when you register, plus 1 Kotini Point for every R 10 spent. Unlock R 50, R 150, and R 350 streetwear vouchers.
          </p>
        </div>

        <GoogleContactsModal
          isOpen={contactsModalOpen}
          onClose={() => setContactsModalOpen(false)}
          accessToken={googleToken}
          connectedEmail={googleEmail}
          onConnectGoogle={onConnectGoogle}
          onDisconnectGoogle={onDisconnectGoogle}
          onTokenExpired={onGoogleTokenExpired}
          isConnecting={googleConnecting}
          authError={googleAuthError}
        />
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setError(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ fullName, phone, province, city, street, suburb, postalCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update profile.');
        return;
      }
      onProfileUpdated(data.user);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch {
      setError('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRedeem = async (tierId: string) => {
    setRedeemingTierId(tierId);
    setLoyaltyError(null);
    setLoyaltyMessage(null);
    try {
      const res = await fetch('/api/loyalty/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ tierId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoyaltyError(data.error || 'Could not redeem reward.');
        return;
      }
      if (data.user) {
        onProfileUpdated(data.user);
      }
      if (data.voucher) {
        setLoyaltyMessage(`Unlocked ${data.voucher.label}: code ${data.voucher.code}`);
      }
    } catch {
      setLoyaltyError('Network error while redeeming reward.');
    } finally {
      setRedeemingTierId(null);
    }
  };

  const loyalty = getLoyaltyProgress(user.kotiniPoints ?? 0);
  const activeVouchers = (user.vouchers || []).filter((v) => !v.used);
  const pointsHistory = user.pointsHistory || [];

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <p className="text-xs text-zinc-500">
            {user.email} · {loyalty.tierName}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0A0A0B]">
            {user.fullName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-[#0A0A0B] hover:border-[#0A0A0B]"
          >
            <Package className="w-4 h-4" />
            <span>My Orders</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-[#CD212A] hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Kotini Points Loyalty & Progress Card */}
      <section
        aria-labelledby="loyalty-heading"
        className="bg-[#0A0A0B] text-white rounded-2xl p-6 sm:p-8 border border-zinc-800 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <TricoloreBar className="h-1 w-14" />
            <div className="flex items-center gap-2 text-xs font-semibold text-[#008C45]">
              <Award className="w-4 h-4" />
              <span>KOTINI POINTS · {loyalty.tierName.toUpperCase()}</span>
            </div>
            <h2 id="loyalty-heading" className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Rewards &amp; Progress
            </h2>
            <p className="text-xs text-zinc-400">
              Earn 1 Kotini Point for every R 10 spent on NDWANGU 2.5 apparel &amp; footwear.
            </p>
          </div>

          <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl px-5 py-4 flex items-center gap-5 shrink-0">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-400">Available Balance</div>
              <div className="font-mono-num text-3xl sm:text-4xl font-extrabold text-white">
                {loyalty.safePoints} <span className="text-base font-semibold text-[#008C45]">pts</span>
              </div>
            </div>
            <div className="h-10 w-px bg-zinc-800" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-400">Lifetime Earned</div>
              <div className="font-mono-num text-lg font-bold text-zinc-200">
                {user.lifetimePoints ?? loyalty.safePoints} pts
              </div>
            </div>
          </div>
        </div>

        {/* Progress Indicator Toward Next Reward */}
        <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Sparkles className="w-4 h-4 text-[#008C45] shrink-0" />
              <span>
                {loyalty.isMaxTierUnlocked
                  ? `All reward tiers unlocked (${loyalty.nextReward.title} ready!)`
                  : `Next Reward: ${loyalty.nextReward.title} (${loyalty.nextReward.pointsRequired} pts)`}
              </span>
            </div>
            <span className="font-mono-num text-xs text-zinc-300">
              {loyalty.isMaxTierUnlocked
                ? `${loyalty.safePoints} / ${loyalty.nextReward.pointsRequired} pts · 100%`
                : `${loyalty.pointsRemaining} pts away (${formatZAR(loyalty.pointsRemaining * 10)} spend) · ${loyalty.progressPct}%`}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={loyalty.progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress toward next Kotini reward"
            className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-[#008C45] via-[#FAFAFA] to-[#CD212A] transition-all duration-500"
              style={{ width: `${Math.max(4, loyalty.progressPct)}%` }}
            />
          </div>

          {/* 3-Step Milestone Track */}
          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
            {LOYALTY_REWARD_TIERS.map((tier) => {
              const reached = loyalty.safePoints >= tier.pointsRequired;
              return (
                <div
                  key={tier.id}
                  className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg border ${
                    reached
                      ? 'border-[#008C45]/60 bg-[#008C45]/15 text-white'
                      : 'border-zinc-800 bg-zinc-950/60 text-zinc-400'
                  }`}
                >
                  <span className="font-mono-num font-semibold">{tier.pointsRequired} pts</span>
                  <span className="truncate">{formatZAR(tier.discountZar)} Off</span>
                </div>
              );
            })}
          </div>
        </div>

        {loyaltyError && (
          <div role="alert" className="p-3 rounded-xl bg-red-950/60 border border-[#CD212A]/40 text-xs text-red-200">
            {loyaltyError}
          </div>
        )}

        {loyaltyMessage && (
          <div role="status" className="p-3 rounded-xl bg-emerald-950/60 border border-[#008C45]/50 text-xs text-emerald-200">
            {loyaltyMessage}
          </div>
        )}

        {/* Redeemable Reward Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {LOYALTY_REWARD_TIERS.map((tier) => {
            const unlocked = loyalty.safePoints >= tier.pointsRequired;
            const remaining = Math.max(0, tier.pointsRequired - loyalty.safePoints);
            return (
              <div
                key={tier.id}
                className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#008C45]">
                      {tier.pointsRequired} Kotini Pts
                    </span>
                    <Gift className={`w-4 h-4 ${unlocked ? 'text-[#008C45]' : 'text-zinc-600'}`} />
                  </div>
                  <h3 className="text-sm font-bold text-white">{tier.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{tier.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!unlocked || redeemingTierId === tier.id}
                  onClick={() => handleRedeem(tier.id)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors bg-[#008C45] text-white hover:bg-[#007338] disabled:bg-zinc-800 disabled:text-zinc-400"
                >
                  {redeemingTierId === tier.id
                    ? 'Unlocking...'
                    : unlocked
                    ? `Redeem ${formatZAR(tier.discountZar)} Voucher`
                    : `${remaining} more pts to unlock`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Active Unlocked Vouchers & Recent Points Activity */}
        {(activeVouchers.length > 0 || pointsHistory.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
            {activeVouchers.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#008C45]" />
                  <span>Unlocked Vouchers ({activeVouchers.length})</span>
                </h3>
                <div className="space-y-2">
                  {activeVouchers.map((voucher) => (
                    <div
                      key={voucher.code}
                      className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono-num text-sm font-bold text-white">{voucher.code}</p>
                        <p className="text-xs text-zinc-400 truncate">
                          {voucher.label} · -{formatZAR(voucher.discountZar)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApplyRewardCode(voucher.code)}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white text-[#0A0A0B] text-xs font-semibold hover:bg-[#008C45] hover:text-white transition-colors shrink-0"
                      >
                        Apply to Bag
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pointsHistory.length > 0 && (
              <div className={`space-y-2.5 ${activeVouchers.length === 0 ? 'lg:col-span-2' : ''}`}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Recent Points Activity
                </h3>
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl divide-y divide-zinc-800">
                  {pointsHistory.slice(0, 5).map((entry) => (
                    <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-zinc-200 truncate">{entry.description}</p>
                        <p className="text-[11px] text-zinc-500">{formatDateZA(entry.createdAt)}</p>
                      </div>
                      <span
                        className={`font-mono-num font-bold shrink-0 ${
                          entry.points >= 0 ? 'text-[#008C45]' : 'text-[#CD212A]'
                        }`}
                      >
                        {entry.points >= 0 ? `+${entry.points}` : entry.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#008C45]" />
              <h2 className="font-display text-xl font-bold text-[#0A0A0B]">Profile &amp; Saved SA Address</h2>
            </div>
            <button
              type="button"
              onClick={() => setContactsModalOpen(true)}
              className="min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-1.5 rounded-xl border border-[#008C45]/40 bg-emerald-50/70 text-[#008C45] text-xs font-semibold hover:bg-emerald-100/80 transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{googleToken ? 'Manage & Sync Google Contacts' : 'Connect Google Contacts'}</span>
            </button>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 border border-[#CD212A]/30 text-xs text-[#CD212A]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Street Address</label>
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Street, complex, unit number"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Suburb</label>
              <input
                type="text"
                value={suburb}
                onChange={(e) => setSuburb(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Province</label>
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value as SouthAfricanProvince)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              >
                {SA_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono-num focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] px-6 py-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#008C45] text-white text-sm font-semibold hover:bg-[#007338] transition-colors"
          >
            {savedNotice && <Check className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : savedNotice ? 'Profile Saved' : 'Save Delivery Details'}</span>
          </button>
        </form>

        {/* Saved Wishlist */}
        <aside className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#0A0A0B]">
            Saved Kotini Pieces ({savedProducts.length})
          </h2>
          {savedProducts.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Tap the heart icon on any product to save it for later.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {savedProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProduct(p)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:text-[#008C45]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{p.name}</p>
                    <p className="text-xs text-zinc-500">{p.category}</p>
                  </div>
                  <span className="font-mono-num text-sm font-semibold shrink-0">
                    {formatZAR(p.priceZar)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      <GoogleContactsModal
        isOpen={contactsModalOpen}
        onClose={() => setContactsModalOpen(false)}
        accessToken={googleToken}
        connectedEmail={googleEmail}
        onConnectGoogle={onConnectGoogle}
        onDisconnectGoogle={onDisconnectGoogle}
        onTokenExpired={onGoogleTokenExpired}
        isConnecting={googleConnecting}
        authError={googleAuthError}
        selectLabel="Fill Address"
        onSelectPerson={(details: ReturnType<typeof extractDeliveryFromPerson>) => {
          if (details.fullName) setFullName(details.fullName);
          if (details.phone) setPhone(details.phone);
          if (details.street) setStreet(details.street);
          if (details.suburb) setSuburb(details.suburb);
          if (details.city) setCity(details.city);
          if (details.province) setProvince(details.province);
          if (details.postalCode) setPostalCode(details.postalCode);
        }}
      />
    </div>
  );
};
