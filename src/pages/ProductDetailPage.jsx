import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Share2,
  ShoppingBag,
  Zap,
  Plus,
  Minus,
  Check,
  Sparkles,
  Droplets,
  Truck,
  Heart,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import ProductMedia from '../components/ProductMedia';
import { discountPercent, formatINR } from '../utils/whatsapp';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings, products, cart, addToCart, updateCartQty, showToast, wishlist, toggleWishlist } = useStore();
  const [product, setProduct] = useState(null);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState(null);
  const [pinError, setPinError] = useState('');

  const handleCheckPin = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinResult(null);
    const clean = pinInput.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPinError('Enter a valid 6-digit Indian PIN code (e.g. 400001).');
      return;
    }
    const res = await fetch(`/api/pincode/${clean}`);
    const data = await res.json();
    if (!res.ok) {
      setPinError(data.error || 'Could not check PIN code');
    } else {
      setPinResult(data);
    }
  };

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setActiveImg(0);
    fetch(`/api/products/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!ignore) {
          setProduct(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-96 animate-pulse rounded-3xl bg-[#E4EDE8]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="font-display text-2xl font-bold text-[#0B3B2E]">Product not found</h2>
        <Link to="/" className="mt-4 inline-block rounded-xl bg-[#0B3B2E] px-5 py-2.5 text-sm font-bold text-white">
          Back to Store
        </Link>
      </div>
    );
  }

  const mediaItems = [
    ...(product.images || []).map((url) => ({ type: 'image', url })),
    ...(product.videos || []).map((url) => ({ type: 'video', url })),
  ];
  const cartItem = cart.find((i) => i.productId === product.id);
  const off = discountPercent(product.price, product.mrp);
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    showToast('Product link copied!');
  };

  const handleBuyNow = () => {
    if (!cartItem) {
      addToCart(product, 1);
    }
    navigate('/cart');
  };

  const activeMedia = mediaItems[activeImg] || mediaItems[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6">
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-2 rounded-xl border border-[#DCE7E1] bg-white px-3.5 py-2 text-xs font-bold text-[#11221B] hover:bg-[#EFF5F1]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="grid gap-8 rounded-3xl glass-card p-5 lg:grid-cols-12 lg:p-8">
        {/* Image & Video Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#EFF5F1]">
            {activeMedia ? (
              activeMedia.type === 'video' ? (
                <video src={activeMedia.url} controls autoPlay loop muted playsInline className="h-full w-full object-cover" />
              ) : (
                <img src={activeMedia.url} alt={product.name} className="h-full w-full object-cover" />
              )
            ) : (
              <ProductMedia images={[]} videos={[]} alt={product.name} />
            )}
            {off > 0 && (
              <span className="absolute left-3.5 top-3.5 rounded-full bg-[#D97706] px-3 py-1 text-xs font-extrabold text-white shadow-sm">
                {off}% OFF
              </span>
            )}
            <button
              onClick={handleShare}
              title="Share product"
              className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#11221B] shadow-md backdrop-blur-xs hover:bg-white"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

          {mediaItems.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {mediaItems.map((m, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImg(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImg === idx ? 'border-[#0D5C46]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  {m.type === 'video' ? (
                    <video src={m.url} muted className="h-full w-full object-cover" />
                  ) : (
                    <img src={m.url} alt="" className="h-full w-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & CTAs */}
        <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {product.category_name && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F2EC] px-3 py-1 text-xs font-bold text-[#0D5C46]">
                  {product.category_emoji} {product.category_name}
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                  wishlist.includes(product.id)
                    ? 'border-rose-500 bg-rose-500 text-white'
                    : 'border-[#DCE7E1] bg-white text-[#436053] hover:border-rose-300 hover:text-rose-600'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${wishlist.includes(product.id) ? 'fill-white' : ''}`} />
                {wishlist.includes(product.id) ? 'Saved' : 'Save Plant'}
              </button>
            </div>

            <h1 className="font-display text-2xl font-bold text-[#0B3B2E] sm:text-3xl">{product.name}</h1>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[#0B3B2E]">
                {formatINR(product.effective_price ?? product.price)}
              </span>
              {(product.mrp || (product.effective_price && product.effective_price < product.price)) && (
                <span className="text-lg text-[#879E93] line-through">
                  {formatINR(product.mrp || product.price)}
                </span>
              )}
              {off > 0 && (
                <span className="rounded-lg bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-extrabold text-[#15803D]">
                  Save {off}%
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              {product.is_frozen ? (
                <span className="inline-flex items-center gap-1.5 text-sky-800">
                  ❄️ {product.freeze_reason || 'Orders Paused / Long-Term Frozen'}
                </span>
              ) : product.in_stock ? (
                <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                  <Check className="h-4 w-4" /> In Stock — Ready for live dispatch
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">Out of Stock</span>
              )}
            </div>

            {/* Indian PIN Code Delivery Checker (inspired by anubias.in) */}
            <form onSubmit={handleCheckPin} className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-3.5 space-y-2">
              <label className="block text-xs font-extrabold text-[#0B3B2E]">
                Check Delivery to Your Indian PIN Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 400001 (Mumbai)"
                  className="flex-1 rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs font-semibold focus:border-[#0D5C46] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0D5C46] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#094736]"
                >
                  Check
                </button>
              </div>
              {pinResult && (
                <p className="text-xs font-bold text-[#15803D]">
                  ✓ We deliver to {pinResult.region}. Estimated arrival: {pinResult.days}.
                </p>
              )}
              {pinError && <p className="text-xs font-bold text-[#B91C1C]">{pinError}</p>}
            </form>

            {/* 3-Step Live-Arrival Guarantee (inspired by anubias.in) */}
            <div className="rounded-2xl border border-[#CBE0D5] bg-[#EFF7F3] p-3.5 text-[11px] leading-relaxed text-[#143326]">
              <p className="font-extrabold text-[#0B3B2E]">🛡️ Live-Arrival Guarantee (3-Step Claim)</p>
              <p className="mt-0.5">
                1) Record 1 continuous unboxing video • 2) WhatsApp us within 12 hrs at{' '}
                <strong>{settings.phone_number || '9619001470'}</strong> • 3) Get free replacement or store credit.
              </p>
            </div>

            {/* Tropical Zone-style Aquascaping Specs Matrix */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/70 bg-white/70 p-3 text-xs sm:grid-cols-4">
              <div className="rounded-xl bg-[#EFF7F3] p-2 text-center">
                <p className="text-[10px] font-bold uppercase text-[#5A7569]">Difficulty</p>
                <p className="mt-0.5 font-extrabold text-[#0B3B2E]">{product.difficulty || 'Easy'}</p>
              </div>
              <div className="rounded-xl bg-sky-50 p-2 text-center">
                <p className="text-[10px] font-bold uppercase text-sky-800">Light</p>
                <p className="mt-0.5 font-extrabold text-sky-950">{product.light_level || 'Low'}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2 text-center">
                <p className="text-[10px] font-bold uppercase text-emerald-800">CO₂</p>
                <p className="mt-0.5 font-extrabold text-emerald-950">{product.co2_level || 'Low'}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-2 text-center">
                <p className="text-[10px] font-bold uppercase text-amber-800">Placement</p>
                <p className="mt-0.5 font-extrabold text-amber-950">{product.placement || 'Midground'}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#355246]">
              <span className="rounded-lg border border-[#DCE7E1] bg-white/80 px-2.5 py-1">
                🌡️ Ideal Temp: 22–27°C
              </span>
              <span className="rounded-lg border border-[#DCE7E1] bg-white/80 px-2.5 py-1">
                ⚗️ Ideal pH: 6.2–7.4
              </span>
              <span className="rounded-lg border border-[#DCE7E1] bg-white/80 px-2.5 py-1">
                ✓ Algae &amp; Pest Inspected
              </span>
            </div>

            {product.description && (
              <div className="rounded-2xl bg-[#F6F9F7] p-4 text-sm leading-relaxed text-[#2C463B]">
                {product.description}
              </div>
            )}

            {product.care_notes && (
              <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#0D5C46]">
                  <Droplets className="h-3.5 w-3.5" />
                  Aquascaping &amp; Care Notes
                </p>
                <p className="text-xs leading-relaxed text-[#3D594D]">{product.care_notes}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs text-[#436053]">
              <div className="flex items-center gap-2 rounded-xl border border-[#E5EDE8] p-3">
                <Truck className="h-4 w-4 text-[#0D5C46]" />
                <span>Moisture-locked PAN India shipping</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-[#E5EDE8] p-3">
                <Sparkles className="h-4 w-4 text-[#D97706]" />
                <span>Pay online via UPI or WhatsApp</span>
              </div>
            </div>
          </div>

          {/* Desktop Action Bar */}
          <div className="flex flex-col gap-3 pt-4 border-t border-[#E6EFEA] sm:flex-row">
            {product.is_frozen ? (
              <button
                disabled
                className="w-full rounded-xl bg-sky-50 py-3.5 text-sm font-bold text-sky-800 cursor-not-allowed"
              >
                ❄️ Temporarily Frozen / Unavailable
              </button>
            ) : !product.in_stock ? (
              <button
                disabled
                className="w-full rounded-xl bg-[#E5ECE8] py-3.5 text-sm font-bold text-[#6E857A] cursor-not-allowed"
              >
                Currently Out of Stock
              </button>
            ) : (
              <>
                {cartItem ? (
                  <div className="flex flex-1 items-center justify-between rounded-xl border-2 border-[#0D5C46] bg-[#EFF7F3] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateCartQty(product.id, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#0D5C46] shadow-xs"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-extrabold text-[#0B3B2E]">
                        {cartItem.qty}
                      </span>
                      <button
                        onClick={() => updateCartQty(product.id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#0D5C46] shadow-xs"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <Link
                      to="/cart"
                      className="rounded-lg bg-[#0D5C46] px-3.5 py-1.5 text-xs font-extrabold text-white"
                    >
                      Go to Cart →
                    </Link>
                  </div>
                ) : (
                  <button
                    onClick={() => addToCart(product, 1)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-[#0D5C46] bg-white py-3.5 text-sm font-extrabold text-[#0D5C46] transition hover:bg-[#EFF7F3]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Add to Cart
                  </button>
                )}

                <button
                  onClick={handleBuyNow}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B3B2E] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0F513E]"
                >
                  <Zap className="h-4 w-4 text-[#FBBF24]" />
                  Buy Now
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Other Products in Store */}
      {related.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#0B3B2E]">Other Products in Store</h2>
            <Link to="/" className="text-xs font-extrabold text-[#0D5C46] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
