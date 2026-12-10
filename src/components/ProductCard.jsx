import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, ShoppingBag, MessageCircle, Snowflake, Star, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductMedia from './ProductMedia';
import ProductShareBar from './ProductShareBar';
import { buildWhatsAppLink, discountPercent, formatINR } from '../utils/whatsapp';

export default function ProductCard({ product }) {
  const { settings, cart, addToCart, updateCartQty, wishlist, toggleWishlist } = useStore();
  const cartItem = cart.find((i) => i.productId === product.id);
  const isSaved = wishlist.includes(product.id);
  const displayPrice = Number(product.effective_price ?? product.price);
  const compareMrp = product.mrp
    ? Number(product.mrp)
    : displayPrice < Number(product.price)
    ? Number(product.price)
    : null;
  const off = discountPercent(displayPrice, compareMrp);
  const askWaHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${settings.store_name || 'MoonStar Cart Aqua'}! Is *${product.name}* (${formatINR(displayPrice)}) currently available?`
  );

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl glass-card transition duration-200 hover:-translate-y-1 hover:shadow-xl">
      <Link to={`/product/${product.id}/${product.slug}`} className="relative aspect-square overflow-hidden bg-[#EFF5F1]">
        <ProductMedia
          images={product.images}
          videos={product.videos}
          alt={product.name}
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
            !product.in_stock || product.is_frozen ? 'opacity-60 grayscale-[35%]' : ''
          }`}
        />

        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {off > 0 && (
            <span className="w-fit rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-white shadow-xs">
              {off}% OFF
            </span>
          )}
          {product.active_promo && (
            <span className="w-fit rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white shadow-xs">
              {product.active_promo.badge_text || 'OFFER'}
            </span>
          )}
        </div>

        <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5">
          <ProductShareBar product={product} compact />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product);
            }}
            aria-label={isSaved ? `Remove ${product.name} from Saved Plants` : `Save ${product.name} to Wishlist`}
            title={isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              isSaved
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-white/85 text-[#4D6B5E] hover:bg-white hover:text-rose-500 shadow-xs'
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-white' : ''}`} />
          </button>
        </div>

        {product.is_best_seller && !product.is_frozen && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#0B3B2E]/90 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FBBF24] shadow-xs">
            <Star className="h-3 w-3 fill-[#FBBF24]" /> Best Seller
          </span>
        )}

        {product.is_frozen ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/35 px-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-3 py-1 text-center text-[11px] font-bold text-sky-200">
              <Snowflake className="h-3.5 w-3.5 shrink-0" />
              {product.freeze_reason || 'Orders Paused / Frozen'}
            </span>
          </div>
        ) : !product.in_stock ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
            <span className="rounded-full bg-[#11221B]/90 px-3 py-1 text-xs font-bold text-white">
              Out of Stock
            </span>
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          {product.category_name && (
            <p className="mb-1 truncate text-[11px] font-semibold uppercase tracking-wide text-[#4D7C69]">
              {product.category_emoji} {product.category_name}
            </p>
          )}
          <Link to={`/product/${product.id}/${product.slug}`}>
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#11221B] group-hover:text-[#0D5C46]">
              {product.name}
            </h3>
          </Link>
          {product.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#587266]">{product.description}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="rounded-md bg-[#0D5C46]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0D5C46]">
              {product.difficulty || 'Easy'}
            </span>
            <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-900">
              {product.light_level || 'Low'} Light
            </span>
            <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
              {product.co2_level === 'Low' ? 'No CO₂' : `${product.co2_level || 'Low'} CO₂`}
            </span>
          </div>
          {product.offer_badge && (
            <span className="mt-1.5 inline-block rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
              {product.offer_badge}
            </span>
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFF4F1]">
          <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
            <span className="text-sm sm:text-base font-extrabold text-[#0B3B2E]">{formatINR(displayPrice)}</span>
            {compareMrp && Number(compareMrp) > displayPrice && (
              <span className="text-[11px] font-medium text-[#879E93] line-through">{formatINR(compareMrp)}</span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={askWaHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`Ask about ${product.name} on WhatsApp`}
              title="Ask on WhatsApp"
              className="neu-btn flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4E8DC] text-[#15803D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>

            {product.is_frozen ? (
              <span className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-800">
                Frozen
              </span>
            ) : !product.in_stock ? (
              <span className="rounded-lg bg-[#F1F5F3] px-2.5 py-1.5 text-[11px] font-bold text-[#6B8277]">
                Sold Out
              </span>
            ) : cartItem ? (
              <div className="flex items-center rounded-xl border border-[#0D5C46] bg-[#0D5C46] text-white shadow-xs">
                <button
                  onClick={() => updateCartQty(product.id, -1)}
                  aria-label={`Decrease quantity of ${product.name}`}
                  className="flex h-8 w-7 items-center justify-center rounded-l-xl hover:bg-[#094736]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-5 text-center text-xs font-extrabold">{cartItem.qty}</span>
                <button
                  onClick={() => updateCartQty(product.id, 1)}
                  aria-label={`Increase quantity of ${product.name}`}
                  className="flex h-8 w-7 items-center justify-center rounded-r-xl hover:bg-[#094736]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => addToCart(product, 1)}
                aria-label={`Add ${product.name} to cart`}
                className="neu-btn-primary flex h-8 shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold text-white"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                ADD
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
