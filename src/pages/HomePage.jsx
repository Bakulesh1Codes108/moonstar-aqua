import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  SlidersHorizontal,
  ChevronDown,
  Star,
  Heart,
  BookOpen,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import MiniBlogAccordion from '../components/MiniBlogAccordion';
import ComingSoonBlogsBlur from '../components/ComingSoonBlogsBlur';
import AmazonReviewsSection, { AmazonCompactRatingPill } from '../components/AmazonReviewsSection';
import SeoHead from '../components/SeoHead';
import { buildWhatsAppLink, formatINR } from '../utils/whatsapp';
import { buildExternalBlogUrl, DEFAULT_COMMUNITY_BLOG_URL } from '../utils/blogLink';

  const HOMEPAGE_FAQS = [
  {
    q: 'Do you offer Same-Day Delivery in Mumbai?',
    a: 'Yes! For Mumbai orders, choose "Mumbai Same-Day Delivery (Porter)" at checkout and message us on WhatsApp (9619001470). Delivery charges are borne at actuals via Porter/local courier.',
  },
  {
    q: 'When do you dispatch PAN-India orders?',
    a: 'To protect live plants from sitting in courier hubs over Sunday, we dispatch PAN-India air parcels on Monday, Tuesday, Wednesday, Thursday & Saturday.',
  },
  {
    q: 'Are these plants suitable for Low-Tech tanks without CO₂?',
    a: 'Yes! Use our Light & Difficulty filter above to pick "Easy" and "Low Light" plants—most of our Anubias Nana, Cryptocoryne Wendtii, Amazon Sword, Red Root Floaters, and Bowl Lotus thrive in warm Indian tap water (24–30°C) without CO₂ injection.',
  },
  {
    q: 'How do I grow a blooming Miniature Bowl Lotus on a balcony?',
    a: 'Pick a wide 14–18 inch non-draining ceramic tub, put 3–4 inches of clean garden clay/silt loam (never floating cocopeat), tuck the pre-sprouted tuber horizontally with growing tips facing up in 2 inches of shallow water, and give 5–6 hours of sunlight.',
  },
  {
    q: 'Can NRIs in Dubai (UAE) or Qatar order — and what are regional shipping laws?',
    a: 'Yes! Aquascapers in Dubai, Abu Dhabi, Sharjah & Doha regularly order live plants/lotus on WhatsApp (+91 9619001470) for delivery to family homes in India via UPI/NRE/NRO, or inquire for non-live dry aquascaping goods. Note on regional law: shipping live plants, soil, fishes, or shrimps across international borders into UAE (MOCCAE) or Qatar (Agricultural Quarantine) legally requires official destination Import Permits + India PQIS Phytosanitary certificates.',
  },
  {
    q: 'What if a plant arrives damaged in transit?',
    a: 'We offer a Live-Arrival Guarantee: record 1 continuous unboxing video and send it promptly on WhatsApp (9619001470) upon delivery for a free replacement or store credit.',
  },
  {
    q: 'How do I make payment after checking out?',
    a: 'When you complete checkout, your full itemized bill, name, phone number & address are DMed directly to our WhatsApp desk (9619001470). Once we confirm fresh stock, we share our personal UPI ID right inside your WhatsApp chat with 0% gateway fee.',
  },
];

export default function HomePage() {
  const { settings, categories, products, activePromotions, loading, cartCount, itemTotal, wishlist, account, requestBlogVisit } =
    useStore();
  const navigate = useNavigate();
  const [selectedCat, setSelectedCat] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [lightFilter, setLightFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [placementFilter, setPlacementFilter] = useState('ALL');
  const [openFaq, setOpenFaq] = useState(0);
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

  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${storeName}, I want help choosing aquatic plants for my tank/pond!`
  );
  const resolvedBlogSetting =
    settings.external_blog_url === undefined ? DEFAULT_COMMUNITY_BLOG_URL : settings.external_blog_url;
  const externalBlogHref = resolvedBlogSetting ? buildExternalBlogUrl(resolvedBlogSetting, account) : '';

  const sortedProducts = useMemo(() => {
    const base = products.filter((p) => {
      if (inStockOnly && (!p.in_stock || p.is_frozen)) return false;
      if (wishlistOnly && !wishlist.includes(p.id)) return false;
      if (lightFilter !== 'ALL' && (p.light_level || 'Low') !== lightFilter) return false;
      if (difficultyFilter !== 'ALL' && (p.difficulty || 'Easy') !== difficultyFilter) return false;
      if (placementFilter !== 'ALL' && (p.placement || 'Midground') !== placementFilter) return false;
      return true;
    });
    if (sortBy === 'price_asc') {
      return [...base].sort((a, b) => Number(a.effective_price ?? a.price) - Number(b.effective_price ?? b.price));
    }
    if (sortBy === 'price_desc') {
      return [...base].sort((a, b) => Number(b.effective_price ?? b.price) - Number(a.effective_price ?? a.price));
    }
    return base;
  }, [products, sortBy, inStockOnly, wishlistOnly, wishlist, lightFilter, difficultyFilter, placementFilter]);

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
      <SeoHead
        title={`${storeName} — Live Aquatic Plants, Bowl Lotus & Aquascaping (India & NRIs)`}
        description={
          settings.about_us ||
          'Live aquarium plants, miniature bowl lotus tubers, dwarf shrimps & plant nutrients from MoonStar Cart Aqua (Dahisar East, Mumbai). Zero-fee WhatsApp billing & UPI.'
        }
        canonicalPath="/"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Store',
            name: storeName,
            description: settings.about_us || settings.store_tagline,
            telephone: `+${String(settings.whatsapp_number || '919619001470').replace(/\D/g, '')}`,
            areaServed: ['IN', 'AE', 'QA', 'OM', 'BH', 'KW'],
            address: {
              '@type': 'PostalAddress',
              streetAddress: settings.address || 'Dahisar East',
              addressLocality: 'Mumbai',
              addressCountry: 'IN',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: HOMEPAGE_FAQS.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          },
        ]}
      />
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
                  className="neu-btn-amber inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-[#0B2B22]"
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

                <button
                  type="button"
                  onClick={() =>
                    requestBlogVisit({ href: externalBlogHref, internalPath: '/blog', onNavigate: navigate })
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-[#FBBF24]/60 bg-[#FBBF24]/20 px-4 py-3 text-sm font-bold text-[#FDE68A] backdrop-blur-md transition hover:bg-[#FBBF24]/30"
                >
                  <BookOpen className="h-4 w-4" />
                  Aquascaping Blog
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/15 text-xs text-[#D1EBDF]">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-[#7EE2B8]" />
                  <span>PAN India Dispatch</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#7EE2B8]" />
                  <span>Direct WhatsApp Billing</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base">🪷</span>
                  <span>Healthy Nursery Stock</span>
                </div>
              </div>
            </div>

            <div className="flex items-end justify-end lg:col-span-5">
              <button
                type="button"
                onClick={toggleHeroVideo}
                aria-label={videoPlaying ? 'Pause aquascape video' : 'Play aquascape video'}
                title={videoPlaying ? 'Pause video' : 'Play video'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white/90 backdrop-blur-md transition hover:bg-black/65 hover:text-white"
              >
                {videoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Tropical Zone-inspired Glassy Trust & Proof Strip */}
      <section className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 rounded-2xl glass-card p-3.5 sm:grid-cols-4">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0D5C46]/10 text-base">
              🌿
            </span>
            <div>
              <p className="font-extrabold text-[#0B3B2E]">{settings.trust_plants_count || '10,000+ Plants'}</p>
              <p className="text-[11px] text-[#587266]">Shipped safely in India</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-[#D97706]">
              <Star className="h-4 w-4 fill-[#F59E0B]" />
            </span>
            <div>
              <p className="font-extrabold text-[#0B3B2E]">
                {settings.trust_rating_value || '4.8'} / 5 Rating
              </p>
              <p className="text-[11px] text-[#587266]">Healthy Nursery Stock</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-800">
              <Truck className="h-4 w-4" />
            </span>
            <div>
              <p className="font-extrabold text-[#0B3B2E]">Mumbai Same-Day</p>
              <p className="text-[11px] text-[#587266]">Porter &amp; PAN-India Air</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-[#15803D]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="font-extrabold text-[#0B3B2E]">Live Arrival</p>
              <p className="text-[11px] text-[#587266]">Guarantee</p>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <AmazonCompactRatingPill
            onJump={() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })}
          />
          <span className="text-[11px] font-semibold text-[#476457]">
            Verified photos, videos &amp; aquascaper reviews below
          </span>
        </div>
      </section>

      {/* Sticky Glassy Category Filter Bar */}
      <div id="catalog" className="sticky top-[88px] z-30 mt-5 glass-header">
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
        {/* Glassy Filter / Light & Difficulty Facets / Sort / Share Full Catalog Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl glass-panel px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0B3B2E]">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filter:
            </span>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/70 bg-white/70 px-3 py-1.5 text-xs font-bold text-[#1E3A2F]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#0D5C46]"
              />
              In Stock Only
            </label>

            <select
              aria-label="Filter by Light"
              value={lightFilter}
              onChange={(e) => setLightFilter(e.target.value)}
              className="rounded-xl border border-white/70 bg-white/75 px-3 py-1.5 text-xs font-bold text-[#11221B]"
            >
              <option value="ALL">Light: All</option>
              <option value="Low">Low Light</option>
              <option value="Medium">Medium Light</option>
              <option value="High">High Light</option>
            </select>

            <select
              aria-label="Filter by Difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="rounded-xl border border-white/70 bg-white/75 px-3 py-1.5 text-xs font-bold text-[#11221B]"
            >
              <option value="ALL">Difficulty: All</option>
              <option value="Easy">Easy (Beginners)</option>
              <option value="Medium">Medium</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              aria-label="Filter by Placement"
              value={placementFilter}
              onChange={(e) => setPlacementFilter(e.target.value)}
              className="rounded-xl border border-white/70 bg-white/75 px-3 py-1.5 text-xs font-bold text-[#11221B]"
            >
              <option value="ALL">Placement: All</option>
              <option value="Foreground">Foreground</option>
              <option value="Midground">Midground</option>
              <option value="Background">Background</option>
              <option value="Floating">Floating</option>
              <option value="Outdoor / Pond">Outdoor / Pond</option>
            </select>

            <button
              type="button"
              onClick={() => setWishlistOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                wishlistOnly
                  ? 'border-rose-500 bg-rose-500 text-white shadow-xs'
                  : 'border-white/70 bg-white/75 text-[#11221B] hover:bg-rose-50'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${wishlistOnly ? 'fill-white' : 'text-rose-500'}`} />
              Saved ({wishlist.length})
            </button>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-white/70 bg-white/75 px-3 py-1.5 text-xs font-bold text-[#11221B]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0D5] bg-[#EFF7F3]/90 px-3.5 py-1.5 text-xs font-extrabold text-[#0D5C46] hover:bg-[#0D5C46] hover:text-white transition"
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
            <div id="community-scroll-sentinel" className="h-1 w-full" aria-hidden="true" />
          </div>
        )}

        {/* BunnyCart-inspired "Start Small. Grow Big." Aquascape Quick Guide */}
        <section className="mt-14 rounded-3xl glass-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">
                Start Small. Grow Big.
              </h2>
              <p className="mt-1 text-xs text-[#587266]">
                4 simple steps to build a thriving planted tank or lotus bowl across India
              </p>
            </div>
            <Link
              to="/catalog"
              className="rounded-xl border border-[#CBE0D5] bg-white/80 px-3.5 py-2 text-xs font-extrabold text-[#0D5C46] hover:bg-white"
            >
              Browse Beginner Price List →
            </Link>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/70 bg-white/75 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0D5C46]">Step 01</p>
              <p className="mt-1 text-sm font-extrabold text-[#0B3B2E]">Pick Easy &amp; Low Light</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5A7569]">
                New tanks do best with hardy Anubias, Java Fern, Floating flora, or Bowl Lotus without CO₂ stress.
              </p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/75 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0D5C46]">Step 02</p>
              <p className="mt-1 text-sm font-extrabold text-[#0B3B2E]">Match Tank Placement</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5A7569]">
                Layer Foreground carpets in front, Midground centerpieces, and tall Background stems behind.
              </p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/75 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0D5C46]">Step 03</p>
              <p className="mt-1 text-sm font-extrabold text-[#0B3B2E]">Moisture-Locked Transit</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5A7569]">
                Same-Day Porter in Mumbai or Mon–Thu &amp; Sat Air dispatch keeps leaves hydrated without weekend delays.
              </p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/75 p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0D5C46]">Step 04</p>
              <p className="mt-1 text-sm font-extrabold text-[#0B3B2E]">Acclimate &amp; Trim</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5A7569]">
                Rinse gently in dechlorinated water, plant in 22–27°C water, and enjoy Guaranteed Live-Arrival support.
              </p>
            </div>
          </div>
        </section>

        {/* Tropical Zone-inspired Aquascaping & Shipping FAQ Accordion */}
        <section className="mt-14 rounded-3xl glass-card p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">
            Aquascaping &amp; Live-Plant Delivery FAQs
          </h2>
          <p className="mt-1 text-xs text-[#587266]">
            Everything hobbyists ask before ordering live plants across Mumbai &amp; India
          </p>

          <div className="mt-4 divide-y divide-[#DCE7E1]">
            {HOMEPAGE_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-[#0B3B2E]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && <p className="mt-2 text-xs leading-relaxed text-[#436053]">{item.a}</p>}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 text-xs">
            <div>
              <p className="font-extrabold text-[#0B3B2E]">Want full aquascaping guides, videos &amp; community showcases?</p>
              <p className="text-[#587266]">Visit our dedicated Aquascape Blog &amp; Community Hub linked to MoonStar Cart Aqua.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                requestBlogVisit({ href: externalBlogHref, internalPath: '/blog', onNavigate: navigate })
              }
              className="neu-btn inline-flex items-center gap-1.5 rounded-xl border border-[#D4E2DA] px-4 py-2 font-extrabold text-[#0D5C46]"
            >
              <BookOpen className="h-3.5 w-3.5" /> Join Aquascaping Blog →
            </button>
          </div>
        </section>

        {/* Minimized Nursery Mini-Blog (Admin-only editable) */}
        <MiniBlogAccordion />

        {/* Frosted Glass-Blur "Coming Soon" Showcase Over Blogs */}
        <ComingSoonBlogsBlur />

        {/* Amazon-style Ratings, Customer Photos/Videos & Verified Comments */}
        <AmazonReviewsSection heading="MoonStar Cart Aqua Reviews, Photos & Videos" />
      </div>

      {/* Floating "All Categories" Pill + Floating Cart Bar */}
      <div className="fixed bottom-4 left-0 right-0 z-30 flex flex-col items-center gap-2.5 px-4 pointer-events-none">
        <button
          onClick={() => setCatModalOpen(true)}
          className="neu-btn-dark pointer-events-auto inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold text-white ring-1 ring-white/20"
        >
          <LayoutGrid className="h-4 w-4 text-[#7EE2B8]" />
          All Categories ({groupedSections.length})
        </button>

        {cartCount > 0 && (
          <Link
            to="/cart"
            className="neu-btn-primary pointer-events-auto flex w-full max-w-md items-center justify-between rounded-2xl px-4 py-3 text-white ring-1 ring-white/20"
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
            <span className="neu-btn-amber inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-extrabold text-[#0B2B22]">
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
