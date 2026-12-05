import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, Sparkles, X, Bell } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  COMMUNITY_COOLDOWN_MS,
  COMMUNITY_MAX_DISMISSALS,
  getCommunityDismissRemainingMs,
  getDismissCount,
  getVisitWaitRemainingMs,
  getVisitorId,
  hasJoinedCommunity,
  trackCommunityEvent,
} from '../utils/community';

export default function WhatsAppCommunityPopin() {
  const { settings } = useStore();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [joined, setJoined] = useState(() => hasJoinedCommunity());
  const [gateTick, setGateTick] = useState(0);

  const communityUrl = String(
    settings.whatsapp_community_url || 'https://chat.whatsapp.com/GlpPCduoRi2G6O0Gr8ghzl'
  ).trim();
  const storeName = settings.store_name || 'MoonStar Cart Aqua';

  const suppressedRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/order-status');

  useEffect(() => {
    if (joined) return;
    const visitorId = getVisitorId();
    const token = localStorage.getItem('moonstar_reviewer_token_v1') || '';
    fetch(`/api/community/status?visitor_id=${encodeURIComponent(visitorId)}`, {
      headers: token ? { 'x-account-token': token } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.joined) {
          localStorage.setItem('moonstar_wa_community_joined_v1', '1');
          setJoined(true);
          setVisible(false);
        }
      })
      .catch(() => {});
  }, [joined, location.pathname]);

  useEffect(() => {
    const dismissCount = getDismissCount();
    if (!communityUrl || suppressedRoute || joined || dismissCount >= COMMUNITY_MAX_DISMISSALS) {
      setVisible(false);
      return;
    }

    // Must satisfy BOTH: >= 3 mins since landing AND (if cancelled once) >= 15 mins break
    const visitWaitMs = getVisitWaitRemainingMs();
    const cooldownWaitMs = getCommunityDismissRemainingMs();
    const blockWaitMs = Math.max(visitWaitMs, cooldownWaitMs);
    if (blockWaitMs > 0) {
      setVisible(false);
      const timer = setTimeout(
        () => setGateTick((t) => t + 1),
        Math.min(blockWaitMs + 150, COMMUNITY_COOLDOWN_MS + 1000)
      );
      return () => clearTimeout(timer);
    }

    const canShowNow = () =>
      !hasJoinedCommunity() &&
      getDismissCount() < COMMUNITY_MAX_DISMISSALS &&
      getVisitWaitRemainingMs() === 0 &&
      getCommunityDismissRemainingMs() === 0;

    const tryOpen = () => {
      if (canShowNow()) setVisible(true);
    };

    const handleScroll = () => {
      const sentinel = document.getElementById('community-scroll-sentinel');
      if (sentinel) {
        const rect = sentinel.getBoundingClientRect();
        if (rect.top <= window.innerHeight + 40) {
          tryOpen();
          return;
        }
      }
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrolledPct = docHeight > 0 ? window.scrollY / docHeight : 0;
      if (scrolledPct >= 0.65 && window.scrollY > 750) {
        tryOpen();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) tryOpen();
      },
      { threshold: 0.05 }
    );

    const sentinel = document.getElementById('community-scroll-sentinel');
    if (sentinel) observer.observe(sentinel);
    window.addEventListener('scroll', handleScroll, { passive: true });
    const settleTimer = setTimeout(handleScroll, 400);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      clearTimeout(settleTimer);
    };
  }, [communityUrl, suppressedRoute, joined, location.pathname, gateTick]);

  const handleDismiss = () => {
    setVisible(false);
    setGateTick((t) => t + 1);
    trackCommunityEvent('DISMISSED', location.pathname);
  };

  const handleJoin = () => {
    setJoined(true);
    setVisible(false);
    trackCommunityEvent('JOINED', location.pathname);
  };

  if (!visible || !communityUrl || suppressedRoute || joined) return null;

  return (
    <aside
      aria-label="Join WhatsApp Community for Rare Plants, Discounts and Giveaways"
      className="fixed bottom-20 left-4 z-40 w-[335px] max-w-[calc(100vw-2rem)] animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-[#86EFAC] bg-white/95 p-4 shadow-2xl backdrop-blur-md sm:bottom-6 sm:left-6"
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close WhatsApp community pop-in"
        className="absolute right-3 top-3 rounded-full p-1 text-[#5A7569] hover:bg-[#EFF7F3] hover:text-[#0B3B2E]"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3 pr-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#16A34A] text-white shadow-sm">
          <Bell className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">
            <Sparkles className="h-3 w-3" /> Rare Drops • Discounts • Giveaways
          </p>
          <h3 className="font-display text-sm font-bold text-[#0B3B2E]">
            Join {storeName} WhatsApp Community
          </h3>
          <p className="text-[11px] leading-relaxed text-[#436053]">
            Join for rare aquatic plants, exclusive discounted stock &amp; regular community giveaways!
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <a
          href={communityUrl}
          target="_blank"
          rel="noreferrer"
          onClick={handleJoin}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#15803D]"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Join WhatsApp Community →
        </a>
        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-xl border border-[#DCE7E1] px-3 py-2 text-[11px] font-bold text-[#5A7569] hover:bg-[#F6F9F7]"
        >
          Later
        </button>
      </div>
    </aside>
  );
}
