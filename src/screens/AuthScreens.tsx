import React, { useState } from 'react';
import { ArrowRight, Lock, UserPlus, Users } from 'lucide-react';
import type { CustomerUser, ScreenId, SouthAfricanProvince } from '../types';
import { SA_PROVINCES } from '../utils/format';
import { BrandMark, TricoloreBar } from '../components/BrandMark';
import { GoogleContactsModal } from '../components/GoogleContactsModal';
import type { extractDeliveryFromPerson } from '../utils/googleContacts';

interface LoginScreenProps {
  onSuccess: (token: string, user: CustomerUser) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const CustomerLoginScreen: React.FC<LoginScreenProps> = ({ onSuccess, onNavigate }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      onSuccess(data.token, data.user);
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8">
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <BrandMark size="sm" />
          <TricoloreBar className="h-1 w-14" />
          <h1 className="font-display text-3xl font-extrabold text-[#0A0A0B]">Customer Sign In</h1>
          <p className="text-sm text-zinc-600">
            Access your saved South African delivery addresses, orders, and parcel tracking.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-[#CD212A]/30 text-xs text-[#CD212A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-700">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.co.za"
              className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-700">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A0A0B] text-white text-sm font-semibold hover:bg-[#008C45] transition-colors disabled:bg-zinc-300"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-zinc-600">New to NDWANGU 2.5?</span>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="min-h-[40px] inline-flex items-center gap-1 font-semibold text-[#008C45] hover:underline"
          >
            <span>Create Customer Account</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface RegisterScreenProps {
  googleToken?: string | null;
  googleEmail?: string | null;
  googleConnecting?: boolean;
  googleAuthError?: string | null;
  onConnectGoogle?: () => Promise<void>;
  onDisconnectGoogle?: () => Promise<void>;
  onGoogleTokenExpired?: () => void;
  onSuccess: (token: string, user: CustomerUser) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const CustomerRegisterScreen: React.FC<RegisterScreenProps> = ({
  googleToken = null,
  googleEmail = null,
  googleConnecting = false,
  googleAuthError = null,
  onConnectGoogle,
  onDisconnectGoogle,
  onGoogleTokenExpired,
  onSuccess,
  onNavigate,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+27 ');
  const [province, setProvince] = useState<SouthAfricanProvince>('Gauteng');
  const [city, setCity] = useState('Johannesburg');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contactsModalOpen, setContactsModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, province, city, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
        return;
      }
      onSuccess(data.token, data.user);
    } catch {
      setError('Unable to reach registration server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-4 sm:py-8">
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <BrandMark size="sm" />
          <TricoloreBar className="h-1 w-14" />
          <h1 className="font-display text-3xl font-extrabold text-[#0A0A0B]">Create Customer Account</h1>
          <p className="text-sm text-zinc-600">
            Join Kotini Lifestyle for faster South African checkout, saved addresses, and real-time courier tracking.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-[#CD212A]/30 text-xs text-[#CD212A]">
            {error}
          </div>
        )}

        {onConnectGoogle && onDisconnectGoogle && onGoogleTokenExpired && (
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50/70 border border-[#008C45]/25">
            <div className="text-xs text-zinc-700">
              <span className="font-semibold text-[#0A0A0B]">Have Google Contacts?</span> Autofill your registration details in one tap.
            </div>
            <button
              type="button"
              onClick={() => setContactsModalOpen(true)}
              className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-[#008C45] text-white text-xs font-semibold hover:bg-[#007338] shrink-0"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Autofill</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Full Name *</label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sipho Dlamini"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sipho@example.co.za"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Mobile Number *</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+27 82 555 0101"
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
              <label className="text-xs font-medium text-zinc-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Johannesburg"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Password (min 6 chars) *</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create password"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-700">Confirm Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#008C45] text-white text-sm font-semibold hover:bg-[#007338] transition-colors disabled:bg-zinc-300"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Creating Account...' : 'Register Account'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-zinc-600">Already registered?</span>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="min-h-[40px] font-semibold text-[#0A0A0B] hover:text-[#008C45]"
          >
            Sign In Instead
          </button>
        </div>
      </div>

      {onConnectGoogle && onDisconnectGoogle && onGoogleTokenExpired && (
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
          selectLabel="Autofill Form"
          onSelectPerson={(details: ReturnType<typeof extractDeliveryFromPerson>) => {
            if (details.fullName) setFullName(details.fullName);
            if (details.email) setEmail(details.email);
            if (details.phone) setPhone(details.phone);
            if (details.province) setProvince(details.province);
            if (details.city) setCity(details.city);
          }}
        />
      )}
    </div>
  );
};
