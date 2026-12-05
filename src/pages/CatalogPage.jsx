import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Printer,
  MessageCircle,
  Copy,
  Check,
  ShoppingBag,
  Plus,
  Minus,
  ArrowLeft,
  Send,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductMedia from '../components/ProductMedia';
import MoonstarLogo from '../components/MoonstarLogo';
import {
  buildFullCatalogWhatsAppText,
  discountPercent,
  formatINR,
} from '../utils/whatsapp';

export default function CatalogPage() {
  const { settings, categories, products, cart, addToCart, updateCartQty, showToast } = useStore();
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [copied, setCopied] = useState(false);

  const storeName = settings.store_name || 'MoonStar Cart Aqua';

  const sections = useMemo(() => {
    return categories
      .map((cat) => ({
        category: cat,
        items: products.filter((p) => p.category_id === cat.id && (!onlyInStock || p.in_stock)),
      }))
      .filter((s) => s.items.length > 0);
  }, [categories, products, onlyInStock]);

  const catalogText = useMemo(
    () => buildFullCatalogWhatsAppText(categories, products, settings, window.location.origin),
    [categories, products, settings]
  );

  // Uses api.whatsapp.com/send?text=... without a fixed phone so owner or customer can pick ANY contact/group in WhatsApp!
  const shareAnyWhatsAppUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(catalogText)}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(catalogText);
    setCopied(true);
    showToast('Full catalog price list copied!');
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-20 sm:px-6 space-y-6">
      {/* Top Action Bar (hidden when printing PDF) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="Back to storefront"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] text-[#11221B] hover:bg-[#EFF5F1]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0B3B2E]">Full Catalog &amp; Price Sheet</h1>
            <p className="text-xs text-[#587266]">
              Send the complete price list to any customer on WhatsApp or save as PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={shareAnyWhatsAppUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#15803D]"
          >
            <Send className="h-3.5 w-3.5" />
            Send Catalog on WhatsApp
          </a>

          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0D5] bg-[#F2F8F5] px-3.5 py-2.5 text-xs font-extrabold text-[#0B3B2E] hover:bg-[#E1F0E8]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy Price List'}
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#0F513E]"
          >
            <Printer className="h-3.5 w-3.5" />
            Save / Print PDF
          </button>
        </div>
      </div>

      {/* Filter & Quick Text Preview */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DCE7E1] bg-white px-3.5 py-2 text-xs font-bold text-[#11221B]">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="accent-[#0D5C46]"
          />
          Show In-Stock Items Only
        </label>

        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0D5C46] hover:underline"
        >
          <ShoppingBag className="h-4 w-4" />
          Go to Cart ({cart.reduce((s, i) => s + i.qty, 0)}) →
        </Link>
      </div>

      {/* Print Header */}
      <div className="rounded-3xl border border-[#DCE7E1] bg-white p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5ECE8] pb-4">
          <div className="flex items-center gap-3">
            <MoonstarLogo size={44} className="shrink-0 rounded-xl shadow-xs" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B3B2E]">{storeName}</h2>
              <p className="mt-1 text-xs text-[#587266]">
                WhatsApp / Call: {settings.phone_number || '9619001470'} • UPI: {settings.upi_id || 'moonstaraqua@upi'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#E6F2EC] px-3 py-1 text-xs font-extrabold text-[#0D5C46]">
            {products.filter((p) => !onlyInStock || p.in_stock).length} Items Listed
          </span>
        </div>

        {sections.map(({ category, items }) => (
          <section key={category.id} className="space-y-2.5 break-inside-avoid">
            <h3 className="flex items-center gap-2 rounded-xl bg-[#F2F8F5] px-3.5 py-2 font-display text-base font-bold text-[#0B3B2E]">
              <span>{category.emoji || '🌿'}</span>
              <span>{category.name}</span>
            </h3>

            <div className="divide-y divide-[#EFF4F1]">
              {items.map((p) => {
                const off = discountPercent(p.price, p.mrp);
                const cartItem = cart.find((i) => i.productId === p.id);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-2.5 px-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EFF5F1]">
                        <ProductMedia images={p.images} videos={p.videos} alt={p.name} compact />
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/product/${p.id}/${p.slug}`}
                          className="block truncate text-sm font-bold text-[#11221B] hover:text-[#0D5C46]"
                        >
                          {p.name}
                        </Link>
                        {p.care_notes && (
                          <p className="truncate text-[11px] text-[#5A7569]">{p.care_notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <span className="text-sm font-extrabold text-[#0B3B2E]">{formatINR(p.price)}</span>
                        {p.mrp && Number(p.mrp) > Number(p.price) && (
                          <span className="ml-1.5 text-xs text-[#879E93] line-through">{formatINR(p.mrp)}</span>
                        )}
                        {off > 0 && <p className="text-[10px] font-extrabold text-[#15803D]">{off}% OFF</p>}
                      </div>

                      <div className="print:hidden">
                        {!p.in_stock ? (
                          <span className="rounded-lg bg-[#F1F5F3] px-2.5 py-1 text-[11px] font-bold text-[#6B8277]">
                            Sold Out
                          </span>
                        ) : cartItem ? (
                          <div className="flex items-center rounded-lg bg-[#0D5C46] text-white">
                            <button
                              onClick={() => updateCartQty(p.id, -1)}
                              aria-label={`Decrease quantity of ${p.name}`}
                              className="px-2 py-1"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-1.5 text-xs font-bold">{cartItem.qty}</span>
                            <button
                              onClick={() => updateCartQty(p.id, 1)}
                              aria-label={`Increase quantity of ${p.name}`}
                              className="px-2 py-1"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(p, 1)}
                            className="rounded-lg border border-[#0D5C46] bg-[#EFF7F3] px-3 py-1 text-xs font-extrabold text-[#0D5C46] hover:bg-[#0D5C46] hover:text-white"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
