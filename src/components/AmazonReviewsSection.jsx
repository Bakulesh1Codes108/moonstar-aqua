import React, { useEffect, useState } from 'react';
import {
  Star,
  ThumbsUp,
  Camera,
  Video,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Upload,
  X,
  LogOut,
  MessageSquarePlus,
  Send,
  Phone,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ACCOUNT_TOKEN_KEY = 'moonstar_reviewer_token_v1';

function StarsRow({ value, size = 'h-4 w-4' }) {
  const rounded = Math.round(Number(value || 0));
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${
            n <= rounded ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#CBD5E1]'
          }`}
        />
      ))}
    </div>
  );
}

export function AmazonCompactRatingPill({ onJump }) {
  const { settings } = useStore();
  const [stats, setStats] = useState({
    averageRating: Number(settings.trust_rating_value || 4.8),
    totalCount: Number(settings.trust_reviews_baseline || 142) + 3,
  });

  useEffect(() => {
    fetch('/api/reviews')
      .then((r) => r.json())
      .then((d) => {
        if (d?.averageRating) {
          setStats({ averageRating: d.averageRating, totalCount: d.totalCount });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <button
      type="button"
      onClick={onJump}
      className="neu-btn inline-flex flex-wrap items-center gap-2 rounded-2xl border border-[#DCE7E1] px-3.5 py-2 text-xs font-bold text-[#0B3B2E]"
    >
      <StarsRow value={stats.averageRating} size="h-3.5 w-3.5" />
      <span className="font-extrabold">{stats.averageRating} out of 5</span>
      <span className="text-[#5A7569]">•</span>
      <span className="text-[#0D5C46] underline">{stats.totalCount} Customer Ratings &amp; Media</span>
    </button>
  );
}

export default function AmazonReviewsSection({ productId = null, heading = 'Customer Reviews, Photos & Videos' }) {
  const { settings, showToast } = useStore();
  const [data, setData] = useState({
    averageRating: Number(settings.trust_rating_value || 4.8),
    totalCount: 0,
    liveCount: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    mediaGallery: [],
    reviews: [],
  });
  const [ratingFilter, setRatingFilter] = useState(null);
  const [mediaOnly, setMediaOnly] = useState(false);

  // Verified Reviewer Account state (Email / Telegram / Phone / Google / Facebook)
  const [accountToken, setAccountToken] = useState(() => localStorage.getItem(ACCOUNT_TOKEN_KEY) || '');
  const [account, setAccount] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState('email'); // email | telegram | phone | social
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authOtpSent, setAuthOtpSent] = useState(false);
  const [authCode, setAuthCode] = useState('');
  const [authDevCode, setAuthDevCode] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneDevCode, setPhoneDevCode] = useState('');
  const [tgSession, setTgSession] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Write Review Form state
  const [composeOpen, setComposeOpen] = useState(false);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revMedia, setRevMedia] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [posting, setPosting] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState(null);

  const loadReviews = async () => {
    const qs = new URLSearchParams();
    if (productId) qs.set('productId', String(productId));
    if (ratingFilter) qs.set('rating', String(ratingFilter));
    if (mediaOnly) qs.set('withMediaOnly', 'true');
    try {
      const res = await fetch(`/api/reviews?${qs.toString()}`);
      if (res.ok) setData(await res.json());
    } catch {
      // ignore offline transient error
    }
  };

  useEffect(() => {
    loadReviews();
  }, [productId, ratingFilter, mediaOnly]);

  useEffect(() => {
    if (!accountToken) {
      setAccount(null);
      return;
    }
    fetch('/api/auth/me', { headers: { 'x-account-token': accountToken } })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d.account) {
          setAccount(d.account);
        } else {
          localStorage.removeItem(ACCOUNT_TOKEN_KEY);
          setAccountToken('');
          setAccount(null);
        }
      })
      .catch(() => {});
  }, [accountToken]);

  const handleSendAccountOtp = async (e) => {
    e.preventDefault();
    if (!authName.trim() || !authEmail.trim()) {
      showToast('Enter your name and email address', 'error');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/email-discount/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not send verification code', 'error');
      } else {
        setAuthOtpSent(true);
        if (json.dev_code) setAuthDevCode(json.dev_code);
        showToast(json.dev_code ? `Email Code: ${json.dev_code}` : `Verification code sent to ${authEmail}`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyAccountOtp = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/email-verify-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName.trim(), email: authEmail.trim(), code: authCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Invalid verification code', 'error');
      } else {
        localStorage.setItem(ACCOUNT_TOKEN_KEY, json.token);
        setAccountToken(json.token);
        setAccount(json.account);
        setAuthModalOpen(false);
        setComposeOpen(true);
        setAuthOtpSent(false);
        setAuthCode('');
        setAuthDevCode('');
        showToast(`Welcome ${json.account.name}! Account verified for reviews & media.`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendPhoneOtp = async (e) => {
    e.preventDefault();
    if (!authName.trim() || !authPhone.trim()) {
      showToast('Enter your name and mobile number', 'error');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not send mobile OTP', 'error');
      } else {
        setPhoneOtpSent(true);
        if (json.demoCode) setPhoneDevCode(json.demoCode);
        showToast(json.demoCode ? `Mobile OTP: ${json.demoCode}` : json.message || 'Mobile OTP sent!');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyPhoneOtp = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/phone-verify-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName.trim(), phone: authPhone.trim(), code: phoneCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Invalid mobile OTP', 'error');
      } else {
        localStorage.setItem(ACCOUNT_TOKEN_KEY, json.token);
        setAccountToken(json.token);
        setAccount(json.account);
        setAuthModalOpen(false);
        setComposeOpen(true);
        setPhoneOtpSent(false);
        setPhoneCode('');
        setPhoneDevCode('');
        showToast(`Welcome ${json.account.name}! Phone account verified.`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartTelegramAuth = async () => {
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/telegram-start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Telegram Bot login unavailable', 'error');
      } else {
        setTgSession(json);
        showToast(`Tap Open Telegram Bot (@${json.botUsername}) and send Start!`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePollTelegramAuth = async () => {
    if (!tgSession?.token) return;
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/telegram-poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tgSession.token, name: authName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not confirm Telegram verification', 'error');
      } else if (!json.verified) {
        showToast('Not confirmed yet — click Open Telegram Bot, press Start, then click Complete Login!', 'info');
      } else {
        localStorage.setItem(ACCOUNT_TOKEN_KEY, json.token);
        setAccountToken(json.token);
        setAccount(json.account);
        setAuthModalOpen(false);
        setComposeOpen(true);
        setTgSession(null);
        showToast(`Welcome ${json.account.name}! Telegram account verified.`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSocialVerifyAttempt = (providerLabel, clientIdValue) => {
    if (!clientIdValue) {
      showToast(
        `${providerLabel} Client ID is not configured yet in Admin Settings — verify free in 5 seconds via Email, Phone OTP, or Telegram!`,
        'info'
      );
      return;
    }
    showToast(`${providerLabel} OAuth Client ID is active (free 50,000 req/mo tier). Sign in below or switch to Email/Telegram/Phone.`);
  };

  const handleUploadReviewMedia = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, Math.max(0, 6 - revMedia.length));
    if (files.length === 0) return;
    setUploadingMedia(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/reviews/upload', {
          method: 'POST',
          headers: { 'x-account-token': accountToken },
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          showToast(json.error || `Upload failed for ${file.name}`, 'error');
        } else {
          uploaded.push(json);
        }
      }
      if (uploaded.length > 0) {
        setRevMedia((prev) => [...prev, ...uploaded].slice(0, 6));
        showToast(`Attached ${uploaded.length} customer photo/video file(s)!`);
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!revComment.trim()) {
      showToast('Please write your review comment', 'error');
      return;
    }
    setPosting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-account-token': accountToken,
        },
        body: JSON.stringify({
          product_id: productId,
          rating: revRating,
          title: revTitle.trim(),
          comment: revComment.trim(),
          media_urls: revMedia,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not post review', 'error');
      } else {
        setRevTitle('');
        setRevComment('');
        setRevMedia([]);
        setRevRating(5);
        setComposeOpen(false);
        await loadReviews();
        showToast('Thank you! Your verified review & media is live.');
      }
    } finally {
      setPosting(false);
    }
  };

  const handleHelpful = async (revId) => {
    const res = await fetch(`/api/reviews/${revId}/helpful`, { method: 'POST' });
    if (res.ok) {
      await loadReviews();
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem(ACCOUNT_TOKEN_KEY);
    setAccountToken('');
    setAccount(null);
    setComposeOpen(false);
  };

  const totalBreakdownVotes = Object.values(data.breakdown || {}).reduce((a, b) => a + Number(b || 0), 0);

  return (
    <section id="reviews" aria-label="Customer Reviews" className="mt-10 rounded-3xl glass-card p-6 sm:p-8 space-y-6">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Amazon-Style Summary & Breakdown Bars */}
        <div className="space-y-4 lg:col-span-4">
          <h2 className="font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">{heading}</h2>
          <div className="flex items-center gap-3">
            <StarsRow value={data.averageRating} size="h-5 w-5" />
            <span className="text-lg font-extrabold text-[#0B3B2E]">{data.averageRating} out of 5</span>
          </div>
          <p className="text-xs font-semibold text-[#5A7569]">
            {data.totalCount} global customer ratings • Verified accounts only
          </p>

          {/* 5-star to 1-star progress bars */}
          <div className="space-y-2 pt-1">
            {[5, 4, 3, 2, 1].map((star) => {
              const cnt = Number(data.breakdown?.[star] || 0);
              const pct = totalBreakdownVotes > 0 ? Math.round((cnt / totalBreakdownVotes) * 100) : 0;
              const isSelected = ratingFilter === star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingFilter(isSelected ? null : star)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-xs transition ${
                    isSelected ? 'bg-[#FEF3C7] font-extrabold' : 'hover:bg-white/60'
                  }`}
                >
                  <span className="w-11 shrink-0 text-left font-bold text-[#0D5C46]">{star} star</span>
                  <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#E5ECE8]">
                    <div
                      className="h-full rounded-full bg-[#F59E0B] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right font-bold text-[#587266]">{pct}%</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-2.5">
            <p className="text-xs font-extrabold text-[#0B3B2E]">Share your tank photos, unboxing video &amp; review</p>
            <p className="text-[11px] text-[#587266]">
              Verified via free Email OTP, Google, or Facebook account to keep reviews 100% genuine.
            </p>
            {account ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-xl bg-[#ECFDF5] px-3 py-2 text-[11px]">
                  <span className="font-extrabold text-[#15803D]">
                    ✓ Verified: {account.name} ({account.auth_provider})
                  </span>
                  <button type="button" onClick={handleSignOut} className="text-[#5A7569] hover:text-[#11221B]">
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setComposeOpen((v) => !v)}
                  className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  {composeOpen ? 'Hide Review Form' : 'Write a Customer Review'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white"
              >
                <ShieldCheck className="h-4 w-4" />
                Verify Account to Review &amp; Upload Media
              </button>
            )}
          </div>
        </div>

        {/* Right: Customer Photos & Videos + Write Form + Reviews List */}
        <div className="space-y-5 lg:col-span-8">
          {/* Customer Media Gallery */}
          {data.mediaGallery?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B2E]">
                Customer Photos &amp; Unboxing Videos ({data.mediaGallery.length})
              </p>
              <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
                {data.mediaGallery.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxMedia(m)}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#DCE7E1] bg-black/5 hover:ring-2 hover:ring-[#0D5C46]"
                  >
                    {m.type === 'video' ? (
                      <>
                        <video src={m.url} muted className="h-full w-full object-cover" />
                        <span className="absolute bottom-1 right-1 rounded bg-black/75 p-1 text-white">
                          <Video className="h-3 w-3" />
                        </span>
                      </>
                    ) : (
                      <img src={m.url} alt="Customer review" className="h-full w-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Write Review Composer */}
          {composeOpen && account && (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-[#CBE0D5] bg-[#FAFDFB] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0B3B2E]">Post Verified Review as {account.name}</h3>
                <button type="button" onClick={() => setComposeOpen(false)} className="text-[#5A7569]">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#355246]">Your Star Rating:</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRevRating(s)}
                    aria-label={`Rate ${s} stars`}
                    className="p-0.5 transition hover:scale-110"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        s <= revRating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#CBD5E1]'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Headline (e.g. Lush green lotus arrived healthy in Pune!)"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs font-semibold"
              />

              <textarea
                required
                rows={3}
                placeholder="Share your experience with packaging, plant health, shipping speed & WhatsApp support..."
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs"
              />

              <div className="flex flex-wrap items-center gap-2">
                <label className="neu-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#CBE0D5] px-3.5 py-2 text-xs font-bold text-[#0D5C46]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingMedia ? 'Uploading...' : 'Add Customer Photos / Unboxing Videos'}
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleUploadReviewMedia}
                    className="hidden"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  {revMedia.map((m, idx) => (
                    <div key={idx} className="relative h-12 w-12 overflow-hidden rounded-lg border border-[#DCE7E1]">
                      {m.type === 'video' ? (
                        <video src={m.url} muted className="h-full w-full object-cover" />
                      ) : (
                        <img src={m.url} alt="" className="h-full w-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => setRevMedia((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-0 top-0 bg-black/75 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={posting}
                className="neu-btn-primary rounded-xl px-5 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
              >
                {posting ? 'Posting Review...' : 'Submit Verified Review'}
              </button>
            </form>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRatingFilter(null);
                setMediaOnly(false);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-bold ${
                !ratingFilter && !mediaOnly
                  ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                  : 'border-[#DCE7E1] bg-white text-[#1E3A2F]'
              }`}
            >
              All Reviews ({data.liveCount})
            </button>
            <button
              type="button"
              onClick={() => setMediaOnly((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${
                mediaOnly
                  ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                  : 'border-[#DCE7E1] bg-white text-[#1E3A2F]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" /> With Photos &amp; Videos
            </button>
            {ratingFilter && (
              <button
                type="button"
                onClick={() => setRatingFilter(null)}
                className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]"
              >
                {ratingFilter} Star Filter ×
              </button>
            )}
          </div>

          {/* Individual Review Cards */}
          <div className="divide-y divide-[#DCE7E1] space-y-4">
            {data.reviews.length === 0 ? (
              <p className="py-6 text-xs text-[#5A7569]">No reviews match this filter yet.</p>
            ) : (
              data.reviews.map((r) => (
                <div key={r.id} className="pt-4 first:pt-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B3B2E] text-xs font-extrabold text-white">
                        {String(r.author_name || 'C').slice(0, 1).toUpperCase()}
                      </span>
                      <span className="text-xs font-extrabold text-[#0B3B2E]">{r.author_name}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                        <CheckCircle2 className="h-3 w-3" /> Verified ({r.auth_provider || 'email'})
                      </span>
                    </div>
                    <span className="text-[11px] text-[#5A7569]">
                      {String(r.created_at || '').slice(0, 10)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StarsRow value={r.rating} size="h-3.5 w-3.5" />
                    {r.title && <h4 className="text-sm font-extrabold text-[#11221B]">{r.title}</h4>}
                  </div>

                  <p className="text-xs leading-relaxed text-[#2C463B]">{r.comment}</p>

                  {r.media_urls?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {r.media_urls.map((m, idx) =>
                        m.type === 'video' ? (
                          <video
                            key={idx}
                            src={m.url}
                            controls
                            className="h-36 max-w-xs rounded-xl border border-[#DCE7E1] bg-black"
                          />
                        ) : (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setLightboxMedia(m)}
                            className="h-24 w-24 overflow-hidden rounded-xl border border-[#DCE7E1]"
                          >
                            <img src={m.url} alt="Customer photo" className="h-full w-full object-cover" />
                          </button>
                        )
                      )}
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleHelpful(r.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DCE7E1] bg-white/80 px-2.5 py-1 text-[11px] font-bold text-[#355246] hover:bg-[#EFF7F3]"
                    >
                      <ThumbsUp className="h-3 w-3 text-[#0D5C46]" />
                      Helpful ({r.helpful_count || 0})
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Account Verification Modal (Email / Telegram / Phone / Google / Facebook) */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Verify reviewer account"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setAuthModalOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl glass-card bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B3B2E]">Verify Account (100% Free)</h3>
                <p className="text-[11px] text-[#587266]">Choose Email, Phone OTP, Telegram, Google, or Facebook</p>
              </div>
              <button type="button" onClick={() => setAuthModalOpen(false)} className="rounded-lg p-1 text-[#5A7569]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSocialVerifyAttempt('Google', settings.google_client_id)}
                className="neu-btn flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE7E1] py-2 text-xs font-extrabold text-[#11221B]"
              >
                <span>G</span> Google (Free 50k/mo)
              </button>
              <button
                type="button"
                onClick={() => handleSocialVerifyAttempt('Facebook', settings.facebook_app_id)}
                className="neu-btn flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE7E1] py-2 text-xs font-extrabold text-[#1D4ED8]"
              >
                <span>f</span> Facebook Account
              </button>
            </div>

            {/* Free Multi-Platform Tabs */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#EFF5F1] p-1 text-[11px] font-extrabold">
              <button
                type="button"
                onClick={() => setAuthTab('email')}
                className={`rounded-lg py-1.5 transition ${authTab === 'email' ? 'bg-white text-[#0B3B2E] shadow-xs' : 'text-[#476457]'}`}
              >
                Email OTP
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('phone')}
                className={`rounded-lg py-1.5 transition ${authTab === 'phone' ? 'bg-white text-[#0B3B2E] shadow-xs' : 'text-[#476457]'}`}
              >
                Phone OTP
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('telegram')}
                className={`rounded-lg py-1.5 transition ${authTab === 'telegram' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-[#476457]'}`}
              >
                Telegram Bot
              </button>
            </div>

            {authTab === 'email' && (
              !authOtpSent ? (
                <form onSubmit={handleSendAccountOtp} className="space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Your Name (shown on review)"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address (Gmail / any email)"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white"
                  >
                    <Mail className="h-4 w-4" />
                    {authBusy ? 'Sending...' : 'Send Free Email Verification Code'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAccountOtp} className="space-y-3">
                  {authDevCode && (
                    <p className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#065F46]">
                      Instant Code: <code className="rounded bg-white px-2 py-0.5 font-mono text-sm">{authDevCode}</code>
                    </p>
                  )}
                  <input
                    required
                    type="text"
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    value={authCode}
                    onChange={(e) => setAuthCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-center font-mono text-sm font-extrabold tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="neu-btn-primary w-full rounded-xl py-2.5 text-xs font-extrabold text-white"
                  >
                    {authBusy ? 'Verifying...' : 'Verify & Unlock Reviews'}
                  </button>
                </form>
              )
            )}

            {authTab === 'phone' && (
              !phoneOtpSent ? (
                <form onSubmit={handleSendPhoneOtp} className="space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Your Name (shown on review)"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
                  />
                  <input
                    required
                    type="tel"
                    placeholder="10-digit Mobile Number (India / WhatsApp)"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white"
                  >
                    <Phone className="h-4 w-4" />
                    {authBusy ? 'Generating OTP...' : 'Send Free Mobile OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
                  {phoneDevCode && (
                    <p className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#065F46]">
                      Mobile OTP: <code className="rounded bg-white px-2 py-0.5 font-mono text-sm">{phoneDevCode}</code>
                    </p>
                  )}
                  <input
                    required
                    type="text"
                    maxLength={6}
                    placeholder="Enter 6-digit mobile OTP"
                    value={phoneCode}
                    onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-center font-mono text-sm font-extrabold tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="neu-btn-primary w-full rounded-xl py-2.5 text-xs font-extrabold text-white"
                  >
                    {authBusy ? 'Verifying...' : 'Verify Phone & Unlock Reviews'}
                  </button>
                </form>
              )
            )}

            {authTab === 'telegram' && (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Your Name (optional — uses Telegram name)"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
                />
                {!tgSession ? (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleStartTelegramAuth}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0284C7] py-2.5 text-xs font-extrabold text-white hover:bg-[#0369A1]"
                  >
                    <Send className="h-4 w-4" />
                    {authBusy ? 'Creating Link...' : 'Start Free Telegram Bot Verification'}
                  </button>
                ) : (
                  <div className="space-y-2.5 rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-3 text-xs">
                    <p className="font-bold text-[#0C4A6E]">
                      1. Open <strong>@{tgSession.botUsername}</strong> &amp; tap <strong>Start</strong>:
                    </p>
                    <a
                      href={tgSession.deepLink}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] py-2 font-extrabold text-white"
                    >
                      Open Telegram Bot <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handlePollTelegramAuth}
                      className="neu-btn-primary w-full rounded-xl py-2 font-extrabold text-white"
                    >
                      {authBusy ? 'Checking Telegram...' : '2. I Pressed Start — Complete Login'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customer Photo / Video Lightbox Modal */}
      {lightboxMedia && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setLightboxMedia(null)}
        >
          <div className="relative max-w-2xl rounded-2xl bg-black p-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {lightboxMedia.type === 'video' ? (
              <video src={lightboxMedia.url} controls autoPlay className="max-h-[75vh] rounded-xl" />
            ) : (
              <img src={lightboxMedia.url} alt="Customer review full" className="max-h-[75vh] rounded-xl" />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
