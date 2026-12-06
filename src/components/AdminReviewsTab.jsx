import React, { useEffect, useState } from 'react';
import {
  Star,
  Trash2,
  Users,
  MessageSquare,
  ShieldCheck,
  Save,
  Plus,
  Upload,
  X,
  Eye,
  EyeOff,
  Pencil,
} from 'lucide-react';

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

  // Admin-only add review / upload customer media composer
  const [addOpen, setAddOpen] = useState(false);
  const [newRev, setNewRev] = useState({
    author_name: '',
    author_email: '',
    auth_provider: 'whatsapp',
    rating: 5,
    title: '',
    comment: '',
    media_urls: [],
  });
  const [uploadingId, setUploadingId] = useState(null);
  const [editingRevId, setEditingRevId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', comment: '' });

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

  const uploadAdminMediaFiles = async (files) => {
    const out = [];
    for (const file of Array.from(files || []).slice(0, 6)) {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'x-admin-pin': pin },
        body: fd,
      });
      const json = await res.json();
      if (res.ok && json.url) {
        out.push({ url: json.url, type: json.kind === 'video' ? 'video' : 'image' });
      }
    }
    return out;
  };

  const handleCreateAdminReview = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
      body: JSON.stringify(newRev),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Could not add review', 'error');
      return;
    }
    setNewRev({
      author_name: '',
      author_email: '',
      auth_provider: 'whatsapp',
      rating: 5,
      title: '',
      comment: '',
      media_urls: [],
    });
    setAddOpen(false);
    await loadHub();
    showToast('Verified review + media saved to database!');
  };

  const handlePatchReview = async (revId, patch, toastMsg) => {
    const res = await fetch(`/api/admin/reviews/${revId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadHub();
      if (toastMsg) showToast(toastMsg);
    }
  };

  const handleAttachMediaToReview = async (rev, files) => {
    if (!files?.length) return;
    setUploadingId(rev.id);
    try {
      const added = await uploadAdminMediaFiles(files);
      if (added.length > 0) {
        const merged = [...(rev.media_urls || []), ...added].slice(0, 10);
        await handlePatchReview(rev.id, { media_urls: merged }, `Added ${added.length} media file(s) to review`);
      }
    } finally {
      setUploadingId(null);
    }
  };

  const handleRemoveMediaFromReview = async (rev, idxToRemove) => {
    const nextMedia = (rev.media_urls || []).filter((_, i) => i !== idxToRemove);
    await handlePatchReview(rev.id, { media_urls: nextMedia }, 'Removed photo/video from review');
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
              Adjust storefront trust counters &amp; connect optional Google / Facebook OAuth Client IDs (Email, Phone &amp; Telegram work free out-of-the-box).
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

      {/* Admin-Only Reviews, Comments & Media Moderation */}
      <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B3B2E]">
              <MessageSquare className="h-4 w-4 text-[#0D5C46]" />
              Admin-Only Reviews, Comments &amp; Customer Media Manager ({reviews.length})
            </h3>
            <p className="text-[11px] text-[#587266]">
              Only accessible on Owner localhost Admin — add customer reviews/photos/videos, edit comments, hide/unhide, remove individual media, or delete reviews.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen((v) => !v)}
            className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {addOpen ? 'Close Composer' : 'Add Review + Media'}
          </button>
        </div>

        {addOpen && (
          <form onSubmit={handleCreateAdminReview} className="rounded-2xl border border-[#CBE0D5] bg-[#FAFDFB] p-4 space-y-3 text-xs">
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                required
                type="text"
                placeholder="Customer Name *"
                value={newRev.author_name}
                onChange={(e) => setNewRev({ ...newRev, author_name: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 font-bold"
              />
              <input
                type="text"
                placeholder="Email or Mobile (optional)"
                value={newRev.author_email}
                onChange={(e) => setNewRev({ ...newRev, author_email: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2"
              />
              <select
                value={newRev.auth_provider}
                onChange={(e) => setNewRev({ ...newRev, auth_provider: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 font-semibold"
              >
                <option value="whatsapp">WhatsApp Verified</option>
                <option value="google">Google Verified</option>
                <option value="telegram">Telegram Verified</option>
                <option value="phone">Phone Verified</option>
                <option value="email">Email Verified</option>
                <option value="facebook">Facebook Verified</option>
              </select>
              <select
                value={newRev.rating}
                onChange={(e) => setNewRev({ ...newRev, rating: Number(e.target.value) })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 font-extrabold text-[#B45309]"
              >
                {[5, 4, 3, 2, 1].map((s) => (
                  <option key={s} value={s}>
                    {s} ★ Stars
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Review Headline (optional)"
              value={newRev.title}
              onChange={(e) => setNewRev({ ...newRev, title: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 font-semibold"
            />
            <textarea
              required
              rows={2}
              placeholder="Customer comment stored permanently in DB..."
              value={newRev.comment}
              onChange={(e) => setNewRev({ ...newRev, comment: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#0D5C46] bg-white px-3 py-2 font-extrabold text-[#0D5C46]">
                <Upload className="h-3.5 w-3.5" />
                Attach Customer Photos / Videos
                <input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const added = await uploadAdminMediaFiles(e.target.files);
                    if (added.length > 0) {
                      setNewRev((prev) => ({
                        ...prev,
                        media_urls: [...prev.media_urls, ...added].slice(0, 10),
                      }));
                    }
                    e.target.value = '';
                  }}
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {newRev.media_urls.map((m, idx) => (
                  <div key={idx} className="relative h-12 w-12 overflow-hidden rounded-lg border border-[#D4E2DA]">
                    {m.type === 'video' ? (
                      <video src={m.url} muted className="h-full w-full object-cover" />
                    ) : (
                      <img src={m.url} alt="" className="h-full w-full object-cover" />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setNewRev((prev) => ({
                          ...prev,
                          media_urls: prev.media_urls.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute right-0 top-0 bg-black/75 p-0.5 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="submit"
                className="ml-auto rounded-xl bg-[#0B3B2E] px-4 py-2 font-extrabold text-white"
              >
                Save Review to DB
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-xs text-[#5A7569]">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-xs text-[#5A7569]">No posted reviews yet.</p>
        ) : (
          <div className="divide-y divide-[#EFF4F1]">
            {reviews.map((rev) => {
              const isEditing = editingRevId === rev.id;
              const isHidden = rev.status !== 'APPROVED';
              return (
                <div key={rev.id} className="space-y-2 py-3.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#0B3B2E]">{rev.author_name}</span>
                        {rev.author_email && <span className="text-[11px] text-[#5A7569]">{rev.author_email}</span>}
                        <span className="rounded-full bg-[#EFF7F3] px-2 py-0.5 text-[10px] font-bold uppercase text-[#0D5C46]">
                          {rev.auth_provider}
                        </span>
                        {isHidden && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                            HIDDEN FROM STORE
                          </span>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={editDraft.title}
                            onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                            placeholder="Review headline"
                            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-1.5 font-bold"
                          />
                          <textarea
                            rows={2}
                            value={editDraft.comment}
                            onChange={(e) => setEditDraft({ ...editDraft, comment: e.target.value })}
                            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-1.5"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await handlePatchReview(rev.id, editDraft, 'Saved review comment changes');
                                setEditingRevId(null);
                              }}
                              className="rounded-lg bg-[#0B3B2E] px-3 py-1 font-extrabold text-white"
                            >
                              Save Text
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingRevId(null)}
                              className="rounded-lg border border-[#DCE7E1] px-3 py-1 font-bold text-[#5A7569]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {rev.title && <p className="font-bold text-[#11221B]">{rev.title}</p>}
                          <p className="text-[#436053]">{rev.comment}</p>
                        </>
                      )}

                      {/* Media thumbnails with individual remove + Admin upload */}
                      <div className="flex flex-wrap items-center gap-2 pt-1.5">
                        {(rev.media_urls || []).map((m, idx) => (
                          <div key={idx} className="relative h-14 w-14 overflow-hidden rounded-xl border border-[#D4E2DA]">
                            {m.type === 'video' ? (
                              <video src={m.url} muted className="h-full w-full object-cover" />
                            ) : (
                              <img src={m.url} alt="" className="h-full w-full object-cover" />
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveMediaFromReview(rev, idx)}
                              aria-label={`Remove media ${idx + 1} from ${rev.author_name}`}
                              title="Remove this photo/video"
                              className="absolute right-0.5 top-0.5 rounded-full bg-black/75 p-0.5 text-white hover:bg-rose-700"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-dashed border-[#0D5C46]/50 bg-[#FAFDFB] px-2.5 py-2 text-[11px] font-bold text-[#0D5C46] hover:bg-[#EFF7F3]">
                          <Upload className="h-3 w-3" />
                          {uploadingId === rev.id ? 'Uploading...' : '+ Photo / Video'}
                          <input
                            type="file"
                            accept="image/*,video/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              handleAttachMediaToReview(rev, e.target.files);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Change star rating for ${rev.author_name}`}
                        value={rev.rating}
                        onChange={(e) =>
                          handlePatchReview(
                            rev.id,
                            { rating: Number(e.target.value) },
                            `Updated rating for ${rev.author_name} to ${e.target.value}★`
                          )
                        }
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
                        onClick={() => {
                          setEditingRevId(rev.id);
                          setEditDraft({ title: rev.title || '', comment: rev.comment || '' });
                        }}
                        aria-label={`Edit review text by ${rev.author_name}`}
                        title="Edit comment"
                        className="rounded-xl border border-[#DCE7E1] bg-white p-2 text-[#0B3B2E] hover:bg-[#EFF7F3]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handlePatchReview(
                            rev.id,
                            { status: isHidden ? 'APPROVED' : 'HIDDEN' },
                            isHidden ? 'Review visible on storefront' : 'Review hidden from storefront'
                          )
                        }
                        aria-label={isHidden ? `Show review by ${rev.author_name}` : `Hide review by ${rev.author_name}`}
                        title={isHidden ? 'Unhide review' : 'Hide from storefront'}
                        className="rounded-xl border border-[#DCE7E1] bg-white p-2 text-[#436053] hover:bg-[#EFF7F3]"
                      >
                        {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteReview(rev)}
                        aria-label={`Delete review by ${rev.author_name}`}
                        title="Delete review permanently"
                        className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#B91C1C] hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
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
