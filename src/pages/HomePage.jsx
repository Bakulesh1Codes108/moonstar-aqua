import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Truck,
  ShieldCheck,
  MessageCircle,
  LayoutGrid,
  X,
  ArrowRight,
  ShoppingBag,
  Search,
  Play,
  Pause,
  FileText,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { buildWhatsAppLink, formatINR } from '../utils/whatsapp';

export default function HomePage() {
  const { settings, categories, products, activePromotions, loading, cartCount, itemTotal } = useStore();
  const [selectedCat, setSelectedCat] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setCatModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleHeroVideo = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play();
      setVideoPlaying(true);
    } else {
      vid.pause();
      setVideoPlaying(false);
    }
  };

  const storeName = settings.store_name || 'MOONSTAR AQUA';
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${storeName}, I want help choosing aquatic plants for my tank/pond!`
  );

  const sortedProducts = useMemo(() => {
    const base = inStockOnly ? products.filter((p) => p.in_stock && !p.is_frozen) : [...products];
    if (sortBy === 'price_asc') {
      return [...base].sort((a, b) => Number(a.effective_price ?? a.price) - Number(b.effective_price ?? b.price));
    }
    if (sortBy === 'price_desc') {
      return [...base].sort((a, b) => Number(b.effective_price ?? b.price) - Number(a.effective_price ?? a.price));
    }
    return base;
  }, [products, sortBy, inStockOnly]);

  const bestSellers = useMemo(
    () => sortedProducts.filter((p) => p.is_best_seller && !p.is_frozen).slice(0, 4),
    [sortedProducts]
  );

  const groupedSections = useMemo(() => {
    const sections = categories
      .map((cat) => ({
        category: cat,
        items: sortedProducts.filter((p) => p.category_id === cat.id),
      }))
      .filter((sec) => sec.items.length > 0);

    const uncategorized = sortedProducts.filter((p) => !p.category_id);
    if (uncategorized.length > 0) {
      sections.push({
        category: { id: 'more', name: 'More Items', slug: 'more-items', emoji: '🌿' },
        items: uncategorized,
      });
    }
    return sections;
  }, [categories, sortedProducts]);

  const visibleSections =
    selectedCat === 'all'
      ? groupedSections
      : groupedSections.filter((s) => String(s.category.id) === String(selectedCat));

  const scrollToSection = (catId, slug) => {
    setSelectedCat('all');
    setCatModalOpen(false);
    setTimeout(() => {
      const el = document.getElementById(`cat-${slug}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="pb-24">
      {/* Full-Bleed Real Aquascaped Aquarium Video Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7">
        <div className="relative overflow-hidden rounded-3xl bg-[#041D15] text-white shadow-2xl min-h-[430px] sm:min-h-[480px] flex items-center">
          {/* Real Aquascape Video Background */}
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            poster="/media/aquascape-poster.jpg"
            className="absolute inset-0 h-full w-full object-cover"
          >
            <source src="/media/aquascape-hero.mp4" type="video/mp4" />
          </video>

          {/* Left-heavy botanical gradient overlay so text stays razor-sharp while tank shines on the right */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#041A13]/92 via-[#06261C]/72 to-[#06261C]/20" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041A13]/80 via-transparent to-transparent sm:hidden" />

          <div className="relative z-10 grid w-full items-end gap-6 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3.5 py-1.5 text-xs font-semibold text-[#A7F3D0] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span>Fresh Nursery Stock • Moisture-Locked Packaging</span>
              </div>

              <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl lg:text-5xl">
                {storeName}
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#E2F2EA] drop-shadow-xs sm:text-base">
                {settings.store_tagline ||
                  'Buy all varieties of live water plants, bowl lotus, pond plants, freshwater aquarium flora & aquascaping essentials.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-3 text-sm font-extrabold text-[#0B2B22] shadow-lg transition hover:bg-[#FBBF24]"
                >
                  Shop Live Plants
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-black/35 px-4 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:bg-black/50"
                >
                  <MessageCircle className="h-4 w-4 text-[#4ADE80]" />
                  Order via WhatsApp
                </a>

                <Link
                  to="/search"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/30 px-4 py-3 text-sm font-semibold text-[#E2F2EA] backdrop-blur-md hover:bg-black/45"
                >
                  <Search className="h-4 w-4" />
                  Search
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/15 text-xs text-[#D1EBDF]">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-[#7EE2B8]" />
                  <span>48h PAN India Dispatch</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#7EE2B8]" />
                  <span>Direct UPI &amp; WhatsApp</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base">🪷</span>
                  <span>Algae-Free Nursery</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-5 lg:justify-end">
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/20 bg-black/45 px-4 py-2.5 backdrop-blur-md shadow-lg">
                <button
                  type="button"
                  onClick={toggleHeroVideo}
                  aria-label={videoPlaying ? 'Pause aquascape video' : 'Play aquascape video'}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
                >
                  {videoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <div className="text-xs">
                  <p className="font-bold text-white">Live Aquascape Showcase</p>
                  <Link
                    to="/order-status/tcupUItf"
                    className="font-bold text-[#7EE2B8] underline hover:text-white"
                  >
                    View Demo Receipt &amp; UPI Pay →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Category Filter Bar */}
      <div id="catalog" className="sticky top-[65px] z-30 mt-6 border-y border-[#E2EBE6] bg-[#F6F8F6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 no-scrollbar">
          <button
            onClick={() => setSelectedCat('all')}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
              selectedCat === 'all'
                ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white shadow-xs'
                : 'border-[#D5E2DB] bg-white text-[#1E3A2F] hover:bg-[#EAF3EE]'
            }`}
          >
            All Products ({products.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(String(cat.id))}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                String(selectedCat) === String(cat.id)
                  ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white shadow-xs'
                  : 'border-[#D5E2DB] bg-white text-[#1E3A2F] hover:bg-[#EAF3EE]'
              }`}
            >
              {cat.emoji || '🌿'} {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Product Catalog Sections */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* Quick Filter / Sort / Share Full Catalog Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2EBE6] bg-white px-4 py-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1E3A2F]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#0D5C46]"
              />
              In Stock Only
            </label>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-1.5 text-xs font-bold text-[#11221B]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0D5] bg-[#EFF7F3] px-3.5 py-1.5 text-xs font-extrabold text-[#0D5C46] hover:bg-[#0D5C46] hover:text-white transition"
          >
            <FileText className="h-3.5 w-3.5" />
            Full Price List / Send Catalog
          </Link>
        </div>

        {/* Active Festival / Timed Offer Showcase */}
        {activePromotions && activePromotions.length > 0 && selectedCat === 'all' && (
          <div className="mb-8 rounded-2xl border border-[#FCD34D] bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7] to-[#FFFBEB] p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#D97706] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  {activePromotions[0].badge_text || 'LIMITED OFFER'}
                </span>
                <h2 className="mt-1 font-display text-lg font-bold text-[#78350F]">
                  {activePromotions[0].title}
                  {Number(activePromotions[0].discount_percent) > 0
                    ? ` — ${activePromotions[0].discount_percent}% OFF`
                    : ''}
                </h2>
                {activePromotions[0].subtitle && (
                  <p className="text-xs text-[#92400E]">{activePromotions[0].subtitle}</p>
                )}
              </div>
              <span className="rounded-xl bg-white/90 px-3 py-1.5 text-xs font-extrabold text-[#B45309] shadow-xs">
                Auto-applied at checkout ✓
              </span>
            </div>
          </div>
        )}

        {/* Best Sellers Strip */}
        {bestSellers.length > 0 && selectedCat === 'all' && !loading && (
          <section className="mb-10">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-lg">
                  🔥
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B3B2E] sm:text-xl">
                    Best Sellers in India
                  </h2>
                  <p className="text-xs font-medium text-[#5A7569]">
                    Most ordered live plants &amp; lotus varieties across India
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={`bs-${product.id}`} product={product} />
              ))}
            </div>
          </section>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[...Array(8)].map((_, idx) => (
              <div key={idx} className="h-72 animate-pulse rounded-2xl bg-[#E5EEE9]" />
            ))}
          </div>
        ) : visibleSections.length === 0 ? (
          <div className="rounded-3xl border border-[#DCE7E1] bg-white p-12 text-center">
            <p className="text-lg font-bold text-[#11221B]">No products in this category yet</p>
            <p className="mt-1 text-sm text-[#5A7569]">
              Add products easily from the Admin Panel or switch to All Categories.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                onClick={() => setSelectedCat('all')}
                className="rounded-xl border border-[#0D5C46] px-4 py-2 text-sm font-bold text-[#0D5C46]"
              >
                Show All Products
              </button>
              <Link to="/admin" className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-sm font-bold text-white">
                + Add Product
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {visibleSections.map(({ category, items }) => (
              <section key={category.id} id={`cat-${category.slug}`} className="scroll-mt-36">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F2EC] text-lg">
                      {category.emoji || '🌿'}
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B3B2E] sm:text-xl">
                        {category.name}
                      </h2>
                      <p className="text-xs font-medium text-[#5A7569]">{items.length} varieties available</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Floating "All Categories" Pill + Floating Cart Bar */}
      <div className="fixed bottom-4 left-0 right-0 z-30 flex flex-col items-center gap-2.5 px-4 pointer-events-none">
        <button
          onClick={() => setCatModalOpen(true)}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#11221B] px-5 py-2.5 text-xs font-extrabold text-white shadow-xl ring-1 ring-white/15 transition hover:scale-105 hover:bg-[#0B3B2E]"
        >
          <LayoutGrid className="h-4 w-4 text-[#7EE2B8]" />
          All Categories ({groupedSections.length})
        </button>

        {cartCount > 0 && (
          <Link
            to="/cart"
            className="pointer-events-auto flex w-full max-w-md items-center justify-between rounded-2xl bg-[#0B3B2E] px-4 py-3 text-white shadow-2xl ring-1 ring-white/15 transition hover:bg-[#0F513E]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <ShoppingBag className="h-4 w-4 text-[#FBBF24]" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#A7F3D0]">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} in cart
                </p>
                <p className="text-sm font-extrabold">{formatINR(itemTotal)} + delivery</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#F59E0B] px-3.5 py-2 text-xs font-extrabold text-[#0B2B22]">
              View Cart <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        )}
      </div>

      {/* All Categories Quick-Jump Modal */}
      {catModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Browse Categories"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
        >
          <div className="fixed inset-0 bg-black/45 backdrop-blur-xs" onClick={() => setCatModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] pb-3">
              <h3 className="font-display text-lg font-bold text-[#0B3B2E]">Browse Categories</h3>
              <button
                onClick={() => setCatModalOpen(false)}
                aria-label="Close categories"
                className="rounded-xl p-1.5 text-[#587266] hover:bg-[#EFF5F1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto divide-y divide-[#EFF4F1]">
              {groupedSections.map(({ category, items }) => (
                <button
                  key={category.id}
                  onClick={() => scrollToSection(category.id, category.slug)}
                  className="flex w-full items-center justify-between py-3 px-2 text-left transition hover:bg-[#F3F8F5] rounded-xl"
                >
                  <span className="flex items-center gap-3 text-sm font-bold text-[#11221B]">
                    <span className="text-lg">{category.emoji || '🌿'}</span>
                    <span>{category.name}</span>
                  </span>
                  <span className="rounded-full bg-[#E6F2EC] px-2.5 py-0.5 text-xs font-bold text-[#0D5C46]">
                    {items.length}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
