import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, Sparkles, X, Bell } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const DISMISS_KEY = 'moonstar_wa_community_dismissed_until';

export default function WhatsAppCommunityPopin() {
  const { settings } = useStore();
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  const communityUrl = String(
    settings.whatsapp_community_url || 'https://chat.whatsapp.com/GlpPCduoRi2G6O0Gr8ghzl'
  ).trim();
  const storeName = settings.store_name || 'MoonStar Cart Aqua';

  // Keep pop-in off Admin, Cart & Order Confirmation pages
  const suppressedRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/order-status');

  useEffect(() => {
    if (!communityUrl || suppressedRoute) {
      setVisible(false);
      return;
    }
    const dismissedUntil = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (Date.now() < dismissedUntil) return;

    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrolledPct = docHeight > 0 ? window.scrollY / docHeight : 0;
      if (window.scrollY > 650 || scrolledPct >= 0.32) {
        setVisible(true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [communityUrl, suppressedRoute]);

  const handleDismiss = (days = 7) => {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + days * 24 * 60 * 60 * 1000));
    setVisible(false);
  };

  if (!visible || !communityUrl || suppressedRoute) return null;

  return (
    <aside
      aria-label="Join WhatsApp Community for Notifications and Discounts"
      className="fixed bottom-20 left-4 z-40 w-[330px] max-w-[calc(100vw-2rem)] animate-[fadeIn_0.25s_ease-out] rounded-3xl border border-[#86EFAC] bg-white/95 p-4 shadow-2xl backdrop-blur-md sm:bottom-6 sm:left-6"
    >
      <button
        type="button"
        onClick={() => handleDismiss(7)}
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
            <Sparkles className="h-3 w-3" /> Alerts &amp; Community Drops
          </p>
          <h3 className="font-display text-sm font-bold text-[#0B3B2E]">
            Join {storeName} WhatsApp Community
          </h3>
          <p className="text-[11px] leading-relaxed text-[#436053]">
            Get weekly fresh harvest alerts, rare lotus tuber drops &amp; community-only subscriber discounts!
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <a
          href={communityUrl}
          target="_blank"
          rel="noreferrer"
          onClick={() => handleDismiss(30)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#15803D]"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Join WhatsApp Community →
        </a>
        <button
          type="button"
          onClick={() => handleDismiss(7)}
          className="rounded-xl border border-[#DCE7E1] px-3 py-2 text-[11px] font-bold text-[#5A7569] hover:bg-[#F6F9F7]"
        >
          Later
        </button>
      </div>
    </aside>
  );
}
