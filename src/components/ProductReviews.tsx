import React, { useEffect, useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import type { CustomerUser, ProductReview } from '../types';
import { formatDateZA } from '../utils/format';

interface ProductReviewsProps {
  productId: string;
  availableSizes: string[];
  user: CustomerUser | null;
  authToken: string | null;
  onStatsChange?: (stats: { averageRating: number; totalReviews: number }) => void;
}

const StarRow: React.FC<{ rating: number; sizeClass?: string }> = ({ rating, sizeClass = 'w-4 h-4' }) => (
  <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={`${sizeClass} ${
          star <= Math.round(rating)
            ? 'fill-[#008C45] text-[#008C45]'
            : 'text-zinc-300'
        }`}
      />
    ))}
  </div>
);

export const ProductReviews: React.FC<ProductReviewsProps> = ({
  productId,
  availableSizes,
  user,
  authToken,
  onStatsChange,
}) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState(user?.fullName || '');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [sizePurchased, setSizePurchased] = useState(availableSizes[0] || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    setAuthorName(user?.fullName || '');
  }, [user?.fullName]);

  useEffect(() => {
    setSizePurchased(availableSizes[0] || '');
    setShowForm(false);
    setError(null);
    setSubmittedNotice(false);

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setReviews(data.reviews || []);
          setAverageRating(data.averageRating || 0);
          setTotalReviews(data.totalReviews || 0);
          onStatsChange?.({
            averageRating: data.averageRating || 0,
            totalReviews: data.totalReviews || 0,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          rating,
          authorName,
          title,
          comment,
          sizePurchased,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your review.');
        return;
      }

      const nextReviews = [data.review, ...reviews];
      setReviews(nextReviews);
      setAverageRating(data.averageRating);
      setTotalReviews(data.totalReviews);
      onStatsChange?.({
        averageRating: data.averageRating,
        totalReviews: data.totalReviews,
      });

      setTitle('');
      setComment('');
      setRating(5);
      setShowForm(false);
      setSubmittedNotice(true);
      setTimeout(() => setSubmittedNotice(false), 3000);
    } catch {
      setError('Network error while posting your review.');
    } finally {
      setSubmitting(false);
    }
  };

  const starCounts = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => r.rating === stars).length;
    const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { stars, count, pct };
  });

  return (
    <section className="space-y-6 pt-6 border-t border-zinc-200" aria-labelledby="reviews-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500">Customer Feedback · Verified Fit &amp; Quality</p>
          <h2 id="reviews-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0B]">
            Customer Reviews &amp; Ratings
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setError(null);
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0A0A0B] text-white text-xs font-semibold hover:bg-[#008C45] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          {showForm ? 'Cancel Review' : 'Write a Review'}
        </button>
      </div>

      {submittedNotice && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-[#008C45]/30 text-xs font-medium text-[#008C45] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Thank you — your review is now live on NDWANGU 2.5.</span>
        </div>
      )}

      {/* Rating Summary + Write Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-4xl font-bold text-[#0A0A0B]">
              {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
            </span>
            <div className="space-y-1">
              <StarRow rating={averageRating} />
              <p className="text-xs text-zinc-500">
                {totalReviews === 0
                  ? 'No reviews yet'
                  : `Based on ${totalReviews} ${totalReviews === 1 ? 'review' : 'reviews'}`}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-100">
            {starCounts.map((row) => (
              <div key={row.stars} className="flex items-center gap-2.5 text-xs">
                <span className="font-mono-num w-8 text-zinc-600">{row.stars}★</span>
                <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#008C45] transition-all duration-300"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="font-mono-num w-6 text-right text-zinc-500">{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-bold text-[#0A0A0B]">Rate &amp; Review This Piece</h3>

              {error && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-[#CD212A]/30 text-xs text-[#CD212A]">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 block">Your Rating *</span>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-zinc-100 transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating ? 'fill-[#008C45] text-[#008C45]' : 'text-zinc-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-mono-num text-xs font-semibold text-[#0A0A0B]">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="review-author" className="text-xs font-medium text-zinc-700">
                    Your Name *
                  </label>
                  <input
                    id="review-author"
                    required
                    type="text"
                    maxLength={60}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Thabo M."
                    className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="review-size" className="text-xs font-medium text-zinc-700">
                    Size Purchased
                  </label>
                  <select
                    id="review-size"
                    value={sizePurchased}
                    onChange={(e) => setSizePurchased(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                  >
                    {availableSizes.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="review-title" className="text-xs font-medium text-zinc-700">
                  Review Headline
                </label>
                <input
                  id="review-title"
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="How is the fit, fabric, and finish?"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="review-comment" className="text-xs font-medium text-zinc-700">
                  Your Review *
                </label>
                <textarea
                  id="review-comment"
                  required
                  rows={3}
                  maxLength={600}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share fit details, comfort, and delivery experience..."
                  className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#0A0A0B]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#008C45] text-white text-sm font-semibold hover:bg-[#007338] transition-colors disabled:bg-zinc-300"
              >
                {submitting ? 'Submitting Review...' : 'Submit Review'}
              </button>
            </form>
          )}

          {loading ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 text-sm text-zinc-500">
              Loading customer reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0A0A0B]">Be the first to review this piece</p>
              <p className="text-xs text-zinc-500">
                Help other South African shoppers choose their size and fit.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <StarRow rating={rev.rating} sizeClass="w-3.5 h-3.5" />
                      <h3 className="text-sm font-semibold text-[#0A0A0B]">{rev.title}</h3>
                    </div>
                    <span className="font-mono-num text-xs text-zinc-500">
                      {formatDateZA(rev.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm text-zinc-700 leading-relaxed">{rev.comment}</p>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 pt-1">
                    <span className="font-medium text-[#0A0A0B]">{rev.authorName}</span>
                    {rev.verifiedCustomer && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#008C45] font-medium">Verified Account</span>
                      </>
                    )}
                    {rev.sizePurchased && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Size {rev.sizePurchased}</span>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
