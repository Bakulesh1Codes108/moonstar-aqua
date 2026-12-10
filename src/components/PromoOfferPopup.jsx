import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Flame, Gift, Maximize2, Minus, Sparkles, Timer, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getVisitStartTime } from '../utils/community';

const POPUP_DISMISS_COUNT_KEY = 'moonstar_promo_popup_dismiss_count_v1';
const POPUP_DISMISS_AT_KEY = 'moonstar_promo_popup_dismissed_at_v1';
const POPUP_MINIMIZED_KEY = 'moonstar_promo_popup_minimized_v1';

const TYPE_STYLES = {
  flash: {
    pillBg: 'bg-gradient-to-r from-[#EA580C] to-[#DC2626] text-white',
    chipBg: 'bg-[#FFF7ED] text-[#C2410C] border-[#FDBA74]',
    border: 'border-[#FB923C]/50',
    icon: Flame,
    shortLabel: '⚡ Flash Sale',
  },
  seasonal: {
    pillBg: 'bg-gradient-to-r from-[#0D5C46] to-[#0284C7] text-white',
    chipBg: 'bg-[#ECFDF5] text-[#0D5C46] border-[#86EFAC]',
    border: 'border-[#34D399]/50',
    icon: Sparkles,
    shortLabel: '🌿 Seasonal Sale',
  },
  festival: {
    pillBg: 'bg-gradient-to-r from-[#7C3AED] via-[#DB2777] to-[#D97706] text-white',
    chipBg: 'bg-[#FAF5FF] text-[#7E22CE] border-[#D8B4FE]',
    border: 'border-[#C084FC]/50',
    icon: Gift,
    shortLabel: '🪔 Festival Offer',
  },
};

function formatCountdown(msLeft) {
  if (msLeft <= 0) return '';
  const totalSec = Math.floor(msLeft / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Storefront Flash / Seasonal / Festival Offer Popup controlled exclusively by Admin.
 * Supports admin-configured landing delay (default 3 mins / 180s), Minimize pill, and Cancel cooldown.
 */
export default function PromoOfferPopup() {
  const { settings } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const [openState, setOpenState] = useState('hidden'); // 'hidden' | 'open' | 'minimized'
  const [tick, setTick] = useState(0);
  const [countdownText, setCountdownText] = useState('');

  const enabled = String(settings.promo_popup_enabled || 'false') === 'true';
  const suppressedRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/order-status');

  const delayMs = Math.max(0, Number(settings.promo_popup_delay_seconds ?? 180)) * 1000;
  const cooldownMinutes = Math.max(0, Number(settings.promo_popup_cooldown_minutes ?? 15));
  const cooldownMs = cooldownMinutes * 60 * 1000;

  const scheduleActive = useMemo(() => {
    const now = Date.now();
    const startRaw = String(settings.promo_popup_start_at || '').trim();
    const endRaw = String(settings.promo_popup_end_at || '').trim();
    if (startRaw) {
      const startMs = Date.parse(startRaw);
      if (!Number.isNaN(startMs) && now < startMs) return false;
    }
    if (endRaw) {
      const endMs = Date.parse(endRaw);
      if (!Number.isNaN(endMs) && now > endMs) return false;
    }
    return true;
  }, [settings.promo_popup_start_at, settings.promo_popup_end_at, tick]);

  useEffect(() => {
    const endRaw = String(settings.promo_popup_end_at || '').trim();
    if (!endRaw) {
      setCountdownText('');
      return undefined;
    }
    const endMs = Date.parse(endRaw);
    if (Number.isNaN(endMs)) {
      setCountdownText('');
      return undefined;
    }
    const update = () => setCountdownText(formatCountdown(endMs - Date.now()));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [settings.promo_popup_end_at]);

  useEffect(() => {
    if (!enabled || suppressedRoute || !scheduleActive) {
      setOpenState('hidden');
      return undefined;
    }

    const dismissCount = Number(sessionStorage.getItem(POPUP_DISMISS_COUNT_KEY) || 0);
    if (dismissCount >= 2 || (dismissCount >= 1 && cooldownMs === 0)) {
      setOpenState('hidden');
      return undefined;
    }

    const isMinimized = sessionStorage.getItem(POPUP_MINIMIZED_KEY) === '1';
    const dismissedAt = Number(sessionStorage.getItem(POPUP_DISMISS_AT_KEY) || 0);
    const cooldownWait = dismissedAt ? Math.max(0, dismissedAt + cooldownMs - Date.now()) : 0;

    const visitStart = getVisitStartTime();
    const landingWait = Math.max(0, visitStart + delayMs - Date.now());
    const remainingWait = Math.max(landingWait, cooldownWait);

    if (remainingWait > 0) {
      setOpenState('hidden');
      const timer = setTimeout(() => setTick((t) => t + 1), Math.min(remainingWait + 150, 2147483000));
      return () => clearTimeout(timer);
    }

    setOpenState(isMinimized ? 'minimized' : 'open');
    return undefined;
  }, [enabled, suppressedRoute, scheduleActive, delayMs, cooldownMs, location.pathname, tick]);

  if (!enabled || suppressedRoute || !scheduleActive || openState === 'hidden') return null;

  const promoType = TYPE_STYLES[settings.promo_popup_type] ? settings.promo_popup_type : 'flash';
  const themeStyle = TYPE_STYLES[promoType];
  const BadgeIcon = themeStyle.icon;

  const badgeText = String(settings.promo_popup_badge || '⚡ FLASH DISCOUNT').trim();
  const titleText = String(settings.promo_popup_title || 'Limited Time Offer').trim();
  const subtitleText = String(settings.promo_popup_subtitle || '').trim();
  const offerCode = String(settings.promo_popup_offer_code || '').trim();
  const ctaLabel = String(settings.promo_popup_cta_label || 'Explore Offer →').trim();
  const ctaLink = String(settings.promo_popup_cta_link || '/#catalog-start').trim();

  const handleMinimize = () => {
    sessionStorage.setItem(POPUP_MINIMIZED_KEY, '1');
    setOpenState('minimized');
  };

  const handleRestore = () => {
    sessionStorage.removeItem(POPUP_MINIMIZED_KEY);
    setOpenState('open');
  };

  const handleCancel = () => {
    const nextCount = Number(sessionStorage.getItem(POPUP_DISMISS_COUNT_KEY) || 0) + 1;
    sessionStorage.setItem(POPUP_DISMISS_COUNT_KEY, String(nextCount));
    sessionStorage.setItem(POPUP_DISMISS_AT_KEY, String(Date.now()));
    sessionStorage.removeItem(POPUP_MINIMIZED_KEY);
    setOpenState('hidden');
    setTick((t) => t + 1);
  };

  const handleCta = () => {
    handleMinimize();
    if (/^https?:\/\//i.test(ctaLink)) {
      window.open(ctaLink, '_blank', 'noopener,noreferrer');
      return;
    }
    if (ctaLink.startsWith('/#')) {
      const hashId = ctaLink.slice(2);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else {
        document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    navigate(ctaLink || '/catalog');
  };

  if (openState === 'minimized') {
    return (
      <div className="fixed bottom-24 right-4 z-40 flex items-center gap-1 rounded-full border border-white/75 glass-card bg-white/95 p-1 pr-2 shadow-xl backdrop-blur-md sm:right-6">
        <button
          type="button"
          onClick={handleRestore}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold shadow-xs ${themeStyle.pillBg}`}
        >
          <BadgeIcon className="h-3.5 w-3.5" />
          <span>{themeStyle.shortLabel}</span>
          <Maximize2 className="h-3 w-3 opacity-90" />
        </button>
        <button
          type="button"
          onClick={handleCancel}
          aria-label="Cancel promo popup"
          title="Dismiss Offer"
          className="rounded-full p-1 text-[#5A7569] hover:bg-black/5 hover:text-[#11221B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Special Offer Popup"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={handleMinimize} />
      <div
        className={`relative z-10 w-full max-w-md overflow-hidden rounded-3xl glass-card bg-white/95 p-6 shadow-2xl border ${themeStyle.border} space-y-4`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow-xs ${themeStyle.pillBg}`}>
            <BadgeIcon className="h-3.5 w-3.5" />
            {badgeText}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleMinimize}
              title="Minimize offer popup"
              aria-label="Minimize offer popup"
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE7E1] bg-white/80 px-2 py-1 text-[11px] font-bold text-[#355246] hover:bg-[#EFF7F3]"
            >
              <Minus className="h-3.5 w-3.5" />
              Minimize
            </button>
            <button
              type="button"
              onClick={handleCancel}
              title="Close offer popup"
              aria-label="Close offer popup"
              className="rounded-lg p-1.5 text-[#5A7569] hover:bg-black/5 hover:text-[#11221B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="font-display text-xl font-bold leading-snug text-[#0B3B2E] sm:text-2xl">
            {titleText}
          </h3>
          {subtitleText && (
            <p className="text-xs leading-relaxed text-[#436053] sm:text-sm">{subtitleText}</p>
          )}
        </div>

        {(offerCode || countdownText) && (
          <div className="flex flex-wrap items-center gap-2">
            {offerCode && (
              <span className={`inline-flex items-center rounded-xl border px-3 py-1 text-xs font-extrabold ${themeStyle.chipBg}`}>
                {offerCode}
              </span>
            )}
            {countdownText && (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#11221B] px-3 py-1 font-mono text-xs font-extrabold text-[#FDE68A]">
                <Timer className="h-3.5 w-3.5" /> Ends in {countdownText}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCta}
            className="neu-btn-primary flex-1 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white"
          >
            {ctaLabel}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-xl border border-[#DCE7E1] px-4 py-2.5 text-xs font-bold text-[#5A7569] hover:bg-[#F6F9F7]"
          >
            No Thanks
          </button>
        </div>
      </div>
    </div>
  );
}
