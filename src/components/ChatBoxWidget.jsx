import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  X,
  ChevronRight,
  Users,
  Sparkles,
  Truck,
  Package,
  Send,
  ArrowLeft,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import MoonstarLogo from './MoonstarLogo';
import { buildWhatsAppLink, formatINR } from '../utils/whatsapp';

export default function ChatBoxWidget() {
  const { settings, products } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('menu'); // 'menu' | 'beginner' | 'shipping' | 'track'
  const [trackCode, setTrackCode] = useState('');
  const [customMsg, setCustomMsg] = useState('');

  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/catalog')) {
    return null;
  }

  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const waNum = settings.whatsapp_number || '919619001470';
  const freeAbove = Number(settings.free_delivery_above || 999);
  const delFee = Number(settings.delivery_charge || 190);

  const expertHref = buildWhatsAppLink(
    waNum,
    `Hi ${storeName}! I need quick advice choosing aquatic plants / lotus for my tank.`
  );
  const vipHref = buildWhatsAppLink(
    waNum,
    `Hi ${storeName}! Please add me to the VIP Nursery Drops & Offer Alerts community list.`
  );

  const beginnerPicks = products
    .filter(
      (p) =>
        p.in_stock &&
        !p.is_frozen &&
        (p.difficulty || 'Easy') === 'Easy' &&
        (p.co2_level || 'Low') === 'Low'
    )
    .slice(0, 4);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackCode.trim();
    if (!cleaned) return;
    setOpen(false);
    navigate(`/order-status/${encodeURIComponent(cleaned)}`);
  };

  const handleQuickSend = (e) => {
    e.preventDefault();
    const text = customMsg.trim() || `Hi ${storeName}, I have a question about live plants.`;
    window.open(buildWhatsAppLink(waNum, text), '_blank', 'noopener,noreferrer');
    setCustomMsg('');
  };

  return (
    <div className="print:hidden fixed bottom-20 right-4 z-40 sm:bottom-5 sm:right-5">
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Aquascape Concierge Chat"
          className="mb-3 w-[calc(100vw-2rem)] max-w-[360px] overflow-hidden rounded-3xl glass-card shadow-2xl border border-white/85"
        >
          {/* Tropical Zone-inspired Bright Emerald/WhatsApp Header */}
          <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0B3B2E] via-[#0F5C44] to-[#16A34A] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              {view !== 'menu' ? (
                <button
                  type="button"
                  onClick={() => setView('menu')}
                  aria-label="Back to chat menu"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <MoonstarLogo size={34} className="shrink-0 rounded-full ring-2 ring-white/40" />
              )}
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-bold leading-tight">
                  How can we help you?
                </p>
                <p className="truncate text-[11px] font-medium text-emerald-100">
                  {storeName} • Direct Aquascaper Support
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat box"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Interactive Body */}
          <div className="max-h-[370px] overflow-y-auto p-3.5 space-y-2.5 bg-white/70 backdrop-blur-md">
            {view === 'menu' && (
              <>
                <a
                  href={expertHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-2xl border-2 border-[#22C55E] bg-[#ECFDF5] p-3 transition hover:bg-[#DCFCE7]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white shadow-xs">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#0B3B2E]">Ask an Expert</p>
                    <p className="text-[11px] leading-snug text-[#3D5C4E]">
                      Personal plant, lotus &amp; CO₂ setup help on WhatsApp
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#15803D]" />
                </a>

                <a
                  href={vipHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-2xl border border-[#DCE7E1] bg-white/90 p-3 transition hover:border-[#0D5C46] hover:bg-white"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3B2E]/10 text-[#0B3B2E]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-extrabold text-[#0B3B2E]">Join Community</p>
                      <span className="rounded-full bg-[#16A34A] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">
                        VIP DEALS
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug text-[#5A7569]">
                      Fresh nursery stock alerts &amp; festival discounts
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#6F877B]" />
                </a>

                <div className="pt-1">
                  <p className="mb-1.5 px-1 text-[10px] font-extrabold uppercase tracking-wider text-[#5A7569]">
                    Instant Help Inside Chat
                  </p>
                  <div className="grid gap-1.5">
                    <button
                      type="button"
                      onClick={() => setView('beginner')}
                      className="flex items-center justify-between rounded-xl border border-[#DCE7E1] bg-white/85 px-3 py-2 text-left text-xs font-bold text-[#11221B] hover:bg-[#EFF7F3]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                        Beginner &amp; Low-Tech Plant Picks
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#6F877B]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setView('shipping')}
                      className="flex items-center justify-between rounded-xl border border-[#DCE7E1] bg-white/85 px-3 py-2 text-left text-xs font-bold text-[#11221B] hover:bg-[#EFF7F3]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Truck className="h-3.5 w-3.5 text-[#0D5C46]" />
                        Mumbai Porter &amp; PAN-India Dispatch
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#6F877B]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setView('track')}
                      className="flex items-center justify-between rounded-xl border border-[#DCE7E1] bg-white/85 px-3 py-2 text-left text-xs font-bold text-[#11221B] hover:bg-[#EFF7F3]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Package className="h-3.5 w-3.5 text-sky-700" />
                        Track My Prepaid Order
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#6F877B]" />
                    </button>
                  </div>
                </div>
              </>
            )}

            {view === 'beginner' && (
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#0B3B2E]">
                  🌱 Easy No-CO₂ Picks in Stock Right Now
                </p>
                {beginnerPicks.length === 0 ? (
                  <p className="text-xs text-[#5A7569]">
                    Browse Easy + Low Light filters on the homepage for hardy starter plants.
                  </p>
                ) : (
                  beginnerPicks.map((p) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/${p.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE7E1] bg-white p-2.5 text-xs hover:border-[#0D5C46]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-[#0B3B2E]">{p.name}</p>
                        <p className="text-[10px] text-[#5A7569]">
                          {p.light_level || 'Low'} Light • {p.placement || 'Midground'}
                        </p>
                      </div>
                      <span className="shrink-0 font-extrabold text-[#0D5C46]">
                        {formatINR(p.effective_price ?? p.price)}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            )}

            {view === 'shipping' && (
              <div className="space-y-2 rounded-2xl border border-[#DCE7E1] bg-white/90 p-3 text-xs text-[#2B463B]">
                <p className="font-extrabold text-[#0B3B2E]">🚚 Live Plant Dispatch Schedule</p>
                <p>
                  • <strong>Mumbai Same-Day (Porter):</strong> Select in Cart to get ₹0 upfront fee and pay Porter rider at actuals.
                </p>
                <p>
                  • <strong>PAN-India Express Air:</strong> {formatINR(delFee)}
                  {freeAbove > 0 ? ` (FREE from ${formatINR(freeAbove)})` : ''}. Dispatched Mon–Thu &amp; Sat to avoid Sunday hub holds.
                </p>
                <p>
                  • <strong>Guarantee:</strong> Send a continuous unboxing video on WhatsApp for Live-Arrival Guarantee coverage.
                </p>
              </div>
            )}

            {view === 'track' && (
              <form onSubmit={handleTrackSubmit} className="space-y-2.5 rounded-2xl border border-[#DCE7E1] bg-white/90 p-3">
                <p className="text-xs font-extrabold text-[#0B3B2E]">📦 Open Your Live Order Receipt</p>
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="Enter order code or phone"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs font-semibold focus:border-[#0D5C46] focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#0B3B2E] py-2 text-xs font-extrabold text-white hover:bg-[#0E4A3A]"
                  >
                    Track Status
                  </button>
                  <Link
                    to="/orders"
                    onClick={() => setOpen(false)}
                    className="rounded-xl border border-[#D4E2DA] px-3 py-2 text-xs font-bold text-[#0D5C46] hover:bg-[#EFF7F3]"
                  >
                    My Orders
                  </Link>
                </div>
              </form>
            )}
          </div>

          {/* Direct WhatsApp Question Composer */}
          <form
            onSubmit={handleQuickSend}
            className="flex items-center gap-2 border-t border-[#DCE7E1] bg-white/90 px-3 py-2.5"
          >
            <input
              type="text"
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
              placeholder="Ask on WhatsApp (tank size, stock...)"
              className="flex-1 rounded-xl border border-[#DCE7E1] bg-white px-3 py-1.5 text-xs focus:border-[#16A34A] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message to WhatsApp"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white transition hover:bg-[#15803D]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Glassy WhatsApp/Chat Trigger Bubble */}
      <button
        type="button"
        onClick={() => {
          setView('menu');
          setOpen((v) => !v);
        }}
        aria-label={open ? 'Close store chat assistant' : 'Open store chat assistant'}
        className="group relative ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#22C55E] to-[#0D5C46] text-white shadow-2xl ring-4 ring-white/75 backdrop-blur-md transition duration-200 hover:scale-105"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FBBF24] opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#F59E0B] ring-2 ring-white" />
          </span>
        )}
      </button>
    </div>
  );
}
