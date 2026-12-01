import React, { useState } from 'react';
import { Check, Mail } from 'lucide-react';

export const NewsletterSignup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: 'error', text: data.error || 'Subscription could not be completed.' });
        return;
      }
      setStatus({ type: 'success', text: data.message });
      if (!data.alreadySubscribed) {
        setEmail('');
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border-b border-zinc-800 pb-8 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-1.5 max-w-md">
        <div className="flex items-center gap-2 text-white">
          <Mail className="w-4 h-4 text-[#008C45] shrink-0" />
          <h3 className="font-display text-xl font-bold tracking-tight">
            Join the Kotini Lifestyle Newsletter
          </h3>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Receive early access to NDWANGU 2.5 drops, restock alerts, and South African pop-up dates.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full lg:w-auto lg:min-w-[420px] space-y-2">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="footer-newsletter-email" className="sr-only">
            Email address for marketing updates
          </label>
          <input
            id="footer-newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#008C45]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#008C45] text-white text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#007338] transition-colors disabled:bg-zinc-700"
          >
            {status?.type === 'success' && <Check className="w-3.5 h-3.5" />}
            <span>{submitting ? 'Subscribing...' : 'Subscribe'}</span>
          </button>
        </div>

        {status && (
          <p
            role={status.type === 'error' ? 'alert' : 'status'}
            className={`text-xs ${status.type === 'success' ? 'text-emerald-400' : 'text-[#ff6b72]'}`}
          >
            {status.text}
          </p>
        )}
      </form>
    </div>
  );
};
