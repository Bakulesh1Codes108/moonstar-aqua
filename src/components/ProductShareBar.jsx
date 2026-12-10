import React, { useEffect, useRef, useState } from 'react';
import { Copy, Facebook, MessageCircle, Share2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildProductShareInfo } from '../utils/socialShare';

/**
 * Reusable social share control for any product card or product detail view.
 * Shares direct link + live price across WhatsApp, Facebook, X, Reddit & clipboard.
 */
export default function ProductShareBar({ product, compact = false }) {
  const { settings, showToast } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  const info = buildProductShareInfo(product, settings.store_name || 'MoonStar Cart Aqua');

  const handleCopyWithPrice = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(`${info.shareText}\n${info.url}`);
      showToast(`Copied "${product.name}" link + ₹${info.livePrice} price!`);
    } catch {
      showToast('Copy failed — use address bar link', 'error');
    }
  };

  if (compact) {
    return (
      <div ref={wrapRef} className="relative z-10">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          aria-label={`Share ${product.name}`}
          title="Share product with image & price"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#11221B] backdrop-blur-md shadow-xs transition hover:bg-white hover:text-[#0D5C46]"
        >
          <Share2 className="h-3.5 w-3.5" />
        </button>

        {menuOpen && (
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="absolute right-0 top-9 z-30 w-44 rounded-2xl border border-[#DCE7E1] bg-white/95 p-1.5 shadow-xl backdrop-blur-md space-y-0.5 text-[11px] font-bold"
          >
            <a
              href={info.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[#15803D] hover:bg-[#ECFDF5]"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Share
            </a>
            <a
              href={info.facebookUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[#1D4ED8] hover:bg-blue-50"
            >
              <Facebook className="h-3.5 w-3.5" /> Facebook / Group
            </a>
            <a
              href={info.xUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[#11221B] hover:bg-slate-100"
            >
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center font-black">𝕏</span> Post on X
            </a>
            <a
              href={info.redditUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[#EA580C] hover:bg-orange-50"
            >
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center font-black">r/</span> Share on Reddit
            </a>
            <button
              type="button"
              onClick={handleCopyWithPrice}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[#0D5C46] hover:bg-[#EFF7F3]"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Link &amp; ₹{info.livePrice}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-2.5 text-[11px] font-extrabold">
      <span className="px-1 text-[#587266]">Share with Image &amp; Price:</span>
      <a
        href={info.whatsappUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] px-2.5 py-1.5 text-[#15803D] hover:bg-[#DCFCE7]"
      >
        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
      </a>
      <a
        href={info.facebookUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1.5 text-[#1D4ED8] hover:bg-[#DBEAFE]"
      >
        <Facebook className="h-3.5 w-3.5" /> Facebook
      </a>
      <a
        href={info.xUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-xl bg-slate-100 border border-slate-200 px-2.5 py-1.5 text-[#11221B] hover:bg-slate-200"
      >
        <span>𝕏</span> X
      </a>
      <a
        href={info.redditUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-xl bg-orange-50 border border-orange-200 px-2.5 py-1.5 text-[#C2410C] hover:bg-orange-100"
      >
        <span>r/</span> Reddit
      </a>
      <button
        type="button"
        onClick={handleCopyWithPrice}
        className="inline-flex items-center gap-1 rounded-xl bg-white border border-[#D4E2DA] px-2.5 py-1.5 text-[#0D5C46] hover:bg-[#EFF7F3]"
      >
        <Copy className="h-3.5 w-3.5" /> Copy Link + ₹{info.livePrice}
      </button>
    </div>
  );
}
