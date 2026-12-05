import React, { useEffect, useState } from 'react';
import { Star, Trash2, Users, MessageSquare, ShieldCheck, Save } from 'lucide-react';

export default function AdminReviewsTab({
  pin,
  adminSettings,
  setAdminSettings,
  onSaveSettings,
  showToast,
}) {
  const [reviews, setReviews] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHub = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reviews-hub', { headers: { 'x-admin-pin': pin } });
      if (res.ok) {
        const d = await res.json();
        setReviews(d.reviews || []);
        setAccounts(d.accounts || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pin) loadHub();
  }, [pin]);

  const handleUpdateReviewRating = async (rev, nextRating) => {
    const res = await fetch(`/api/admin/reviews/${rev.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ rating: nextRating }),
    });
    if (res.ok) {
      await loadHub();
      showToast(`Updated rating for ${rev.author_name} to ${nextRating}★`);
    }
  };

  const handleDeleteReview = async (rev) => {
    if (!window.confirm(`Delete review by "${rev.author_name}"?`)) return;
    const res = await fetch(`/api/admin/reviews/${rev.id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await loadHub();
      showToast('Review deleted');
    }
  };

  const handleDeleteAccount = async (acct) => {
    if (
      !window.confirm(
        `Delete verified account "${acct.name} (${acct.email})" AND their posted reviews?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/accounts/${acct.id}?deleteReviews=1`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await loadHub();
      showToast('Verified customer account deleted');
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Control Over Trust Numbers & Social Auth IDs */}
      <form
        onSubmit={onSaveSettings}
        className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">
              Trust Rating Numbers &amp; Verified Social Login Settings
            </h2>
            <p className="text-xs text-[#587266]">
              Adjust storefront trust counters &amp; connect optional Google / Facebook OAuth Client IDs (Email OTP works free out-of-the-box).
            </p>
          </div>
          <button
            type="submit"
            className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            Save Trust Settings
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#355246]">Plants Shipped Headline</label>
            <input
              type="text"
              value={adminSettings.trust_plants_count || '10,000+ Plants'}
              onChange={(e) => setAdminSettings({ ...adminSettings, trust_plants_count: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#355246]">Base Rating Value (1.0–5.0)</label>
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={adminSettings.trust_rating_value || '4.8'}
              onChange={(e) => setAdminSettings({ ...adminSettings, trust_rating_value: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#355246]">Baseline Verified Ratings Count</label>
            <input
              type="number"
              min="0"
              value={adminSettings.trust_reviews_baseline || '142'}
              onChange={(e) => setAdminSettings({ ...adminSettings, trust_reviews_baseline: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 font-bold"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#355246]">Google OAuth Client ID (Optional)</label>
            <input
              type="text"
              placeholder="xxx.apps.googleusercontent.com"
              value={adminSettings.google_client_id || ''}
              onChange={(e) => setAdminSettings({ ...adminSettings, google_client_id: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#355246]">Facebook App ID (Optional)</label>
            <input
              type="text"
              placeholder="123456789012345"
              value={adminSettings.facebook_app_id || ''}
              onChange={(e) => setAdminSettings({ ...adminSettings, facebook_app_id: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
            />
          </div>
        </div>
      </form>

      {/* Customer Reviews Moderation */}
      <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-3 shadow-xs">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B3B2E]">
          <MessageSquare className="h-4 w-4 text-[#0D5C46]" />
          Posted Customer Reviews &amp; Media ({reviews.length})
        </h3>

        {loading ? (
          <p className="text-xs text-[#5A7569]">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-xs text-[#5A7569]">No posted reviews yet.</p>
        ) : (
          <div className="divide-y divide-[#EFF4F1]">
            {reviews.map((rev) => (
              <div key={rev.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#0B3B2E]">{rev.author_name}</span>
                    <span className="text-[11px] text-[#5A7569]">{rev.author_email}</span>
                    <span className="rounded-full bg-[#EFF7F3] px-2 py-0.5 text-[10px] font-bold text-[#0D5C46]">
                      {rev.auth_provider}
                    </span>
                  </div>
                  {rev.title && <p className="font-bold text-[#11221B]">{rev.title}</p>}
                  <p className="text-[#436053]">{rev.comment}</p>
                  {rev.media_urls?.length > 0 && (
                    <p className="text-[11px] font-bold text-[#0D5C46]">
                      📎 {rev.media_urls.length} customer photo/video attachment(s)
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Change star rating for ${rev.author_name}`}
                    value={rev.rating}
                    onChange={(e) => handleUpdateReviewRating(rev, Number(e.target.value))}
                    className="rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-2.5 py-1.5 text-xs font-extrabold text-[#B45309]"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>
                        {s} ★
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(rev)}
                    aria-label={`Delete review by ${rev.author_name}`}
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verified Reviewer Accounts Directory (Keep / Delete Account) */}
      <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-3 shadow-xs">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B3B2E]">
          <Users className="h-4 w-4 text-[#0D5C46]" />
          Verified Reviewer Accounts ({accounts.length}) — Keep or Delete
        </h3>
        {accounts.length === 0 ? (
          <p className="text-xs text-[#5A7569]">No verified reviewer accounts yet.</p>
        ) : (
          <div className="divide-y divide-[#EFF4F1]">
            {accounts.map((acct) => (
              <div key={acct.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                  <span className="font-extrabold text-[#0B3B2E]">{acct.name}</span>
                  <span className="text-[#436053]">
                    {acct.telegram_username || acct.phone || acct.email}
                  </span>
                  <span className="rounded-full bg-[#E6F2EC] px-2 py-0.5 text-[10px] font-bold uppercase text-[#0D5C46]">
                    {acct.auth_provider}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      String(acct.traffic_type || '').includes('AI')
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-sky-50 text-sky-900'
                    }`}
                  >
                    {acct.traffic_type || 'Human Verified'}
                  </span>
                  {acct.whatsapp_community_joined ? (
                    <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                      ✓ WA Community
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAccount(acct)}
                  aria-label={`Delete account ${acct.email}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-[11px] font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Account
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
