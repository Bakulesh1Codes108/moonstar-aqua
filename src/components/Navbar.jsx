import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  MessageCircle,
  ChevronDown,
  ShieldCheck,
  Package,
  Store,
  ArrowRight,
  Sun,
  Moon,
  UserCheck,
  LogIn,
  BookOpen,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import MoonstarLogo from './MoonstarLogo';
import { isLocalOwnerHost } from '../utils/adminAccess';
import { trackCommunityEvent } from '../utils/community';
import { buildWhatsAppLink, formatINR } from '../utils/whatsapp';
import { buildExternalBlogUrl, DEFAULT_COMMUNITY_BLOG_URL } from '../utils/blogLink';

export default function Navbar() {
  const {
    settings,
    categories,
    products,
    activePromotions,
    cartCount,
    theme,
    toggleTheme,
    account,
    openProfileAuth,
    signOutAccount,
    requestBlogVisit,
  } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shopDropOpen, setShopDropOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const searchContainerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setQuickSearchOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setQuickSearchOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const liveMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category_name?.toLowerCase().includes(q) ||
          p.placement?.toLowerCase().includes(q) ||
          p.difficulty?.toLowerCase().includes(q) ||
          p.light_level?.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, quickQuery]);

  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${storeName}, I would like to inquire about live aquatic plants!`
  );
  const waCommunityUrl =
    settings.whatsapp_community_url || 'https://chat.whatsapp.com/GlpPCduoRi2G6O0Gr8ghzl';
  const resolvedBlogSetting =
    settings.external_blog_url === undefined ? DEFAULT_COMMUNITY_BLOG_URL : settings.external_blog_url;
  const externalBlogHref = resolvedBlogSetting ? buildExternalBlogUrl(resolvedBlogSetting, account) : '';
  const topPromo = activePromotions && activePromotions[0];
  const freeAbove = Number(settings.free_delivery_above || 999);
  const delFee = Number(settings.delivery_charge || 190);
  const storePaused = String(settings.store_paused || 'false') === 'true';
  const pauseBannerText = settings.pause_banner_text || '';
  const customTopHeader = String(settings.top_promo_header_text || '').trim();

  const handleCategoryNav = (slug) => {
    setDrawerOpen(false);
    setShopDropOpen(false);
    navigate(`/?category=${encodeURIComponent(slug)}`);
    setTimeout(() => {
      const el = document.getElementById(`cat-${slug}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#0B3B2E] focus:px-4 focus:py-2 focus:text-xs focus:font-extrabold focus:text-white"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 glass-header shadow-xs">
        {storePaused && pauseBannerText && (
          <div className="bg-[#FEF3C7] border-b border-[#FDE68A] px-3 py-1.5 text-center text-[11px] font-extrabold text-[#78350F]">
            ⏸️ {pauseBannerText}
          </div>
        )}
        {/* Top Offer & Shipping Bar (customizable in Admin) */}
        <div className="bg-[#0B3B2E] px-3 py-1.5 text-center text-[11px] font-bold text-[#ECFDF5]">
          {customTopHeader ? (
            <span>{customTopHeader}</span>
          ) : (
            <>
              {topPromo ? (
                <span>
                  🎉 <span className="text-[#FBBF24]">{topPromo.title}</span>
                  {Number(topPromo.discount_percent) > 0 ? ` — Extra ${topPromo.discount_percent}% OFF` : ''} •{' '}
                </span>
              ) : null}
              <span>
                Live Plants Grown Fresh • Shipping ₹{delFee} across India
                {freeAbove > 0 ? `, FREE from ₹${freeAbove}` : ''} • Prepaid Live-Arrival Guarantee{' '}
              </span>
              <a
                href={waCommunityUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackCommunityEvent('JOINED', location.pathname)}
                className="ml-1.5 inline-flex items-center rounded-full bg-[#16A34A] px-2 py-0.5 text-[10px] font-extrabold text-white hover:bg-[#15803D]"
              >
                Join WhatsApp Notifications →
              </a>
            </>
          )}
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-[#DDE7E1] bg-[#F6F9F7] text-[#11221B] hover:bg-[#EAF3EE] lg:hidden"
            >
              <Menu className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0 group">
              <MoonstarLogo size={36} className="shrink-0 rounded-xl shadow-sm ring-1 ring-white/50 sm:h-10 sm:w-10" />
              <div className="min-w-0">
                <p className="font-display text-xs font-bold leading-tight tracking-tight text-[#0B3B2E] sm:truncate sm:text-base">
                  {storeName}
                </p>
                <p className="hidden text-[11px] font-medium text-[#4F6B5E] sm:block">
                  Live Aquatic Plants &amp; Aquascaping Studio
                </p>
              </div>
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden items-center gap-6 lg:flex">
            <Link
              to="/"
              className={`text-sm font-semibold transition-colors ${
                location.pathname === '/' ? 'text-[#0D5C46]' : 'text-[#344E43] hover:text-[#0D5C46]'
              }`}
            >
              Home
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setShopDropOpen(true)}
              onMouseLeave={() => setShopDropOpen(false)}
            >
              <button
                onClick={() => setShopDropOpen((v) => !v)}
                className="flex items-center gap-1 text-sm font-semibold text-[#344E43] hover:text-[#0D5C46]"
              >
                Shop <ChevronDown className="h-4 w-4" />
              </button>
              {shopDropOpen && (
                <div className="absolute left-0 top-full pt-2">
                  <div className="w-72 max-h-96 overflow-y-auto rounded-2xl border border-[#DCE7E1] bg-white p-2 shadow-xl">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => handleCategoryNav(cat.slug)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#1F352B] hover:bg-[#EFF7F3] hover:text-[#0D5C46]"
                      >
                        <span>{cat.emoji || '🌿'}</span>
                        <span className="truncate">{cat.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/catalog"
              className={`text-sm font-semibold transition-colors ${
                location.pathname === '/catalog' ? 'text-[#0D5C46]' : 'text-[#344E43] hover:text-[#0D5C46]'
              }`}
            >
              Price List
            </Link>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                requestBlogVisit({ href: externalBlogHref, internalPath: '/blog', onNavigate: navigate });
              }}
              className={`text-sm font-semibold transition-colors ${
                location.pathname.startsWith('/blog') ? 'text-[#0D5C46]' : 'text-[#344E43] hover:text-[#0D5C46]'
              }`}
            >
              Aquascaping Blog
            </button>

            <Link
              to="/orders"
              className={`text-sm font-semibold transition-colors ${
                location.pathname.startsWith('/order') ? 'text-[#0D5C46]' : 'text-[#344E43] hover:text-[#0D5C46]'
              }`}
            >
              My Orders
            </Link>

            <Link
              to="/policy"
              className={`text-sm font-semibold transition-colors ${
                location.pathname === '/policy' ? 'text-[#0D5C46]' : 'text-[#344E43] hover:text-[#0D5C46]'
              }`}
            >
              Policies
            </Link>

            {isLocalOwnerHost() && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0D5] bg-[#F2F8F5] px-3 py-1 text-xs font-bold text-[#0D5C46] hover:bg-[#E1F0E8]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Add Products / Admin
              </Link>
            )}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to white light theme' : 'Switch to black dark theme'}
              title={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Black Dark Theme'}
              className="neu-btn flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#DDE7E1] text-[#0B3B2E]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4.5 w-4.5 text-[#FBBF24]" />
              ) : (
                <Moon className="h-4.5 w-4.5 text-[#0D5C46]" />
              )}
            </button>

            {account ? (
              <button
                type="button"
                onClick={signOutAccount}
                title={`Signed in as ${account.name} (${account.auth_provider}) — Tap to sign out`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#86EFAC] bg-[#ECFDF5] px-2.5 py-2 text-[11px] font-extrabold text-[#15803D] hover:bg-[#DCFCE7] transition"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span className="max-w-[85px] truncate">{account.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openProfileAuth()}
                title="Sign In / Verify Customer Profile (Free)"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0D5] bg-[#F2F8F5] px-2.5 py-2 text-[11px] font-extrabold text-[#0B3B2E] hover:bg-[#E1F0E8] transition"
              >
                <LogIn className="h-3.5 w-3.5 text-[#0D5C46]" />
                Sign In
              </button>
            )}

            <a
              href={waCommunityUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackCommunityEvent('JOINED', location.pathname)}
              title="Join WhatsApp Community for Stock Alerts & Discounts"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#86EFAC] bg-[#ECFDF5] px-2.5 py-2 text-[11px] font-extrabold text-[#15803D] hover:bg-[#DCFCE7] transition"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[#16A34A]" />
              Join Community
            </a>

            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              title="Chat on WhatsApp"
              className="neu-btn hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4E8DC] text-[#15803D]"
            >
              <MessageCircle className="h-5 w-5" />
            </a>

            <div ref={searchContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setQuickSearchOpen((v) => !v)}
                aria-label="Live plant search"
                title="Quick search plants"
                className="neu-btn flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#DDE7E1] text-[#11221B]"
              >
                <Search className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
              </button>

              {quickSearchOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-2xl border border-[#DCE7E1] bg-white/95 p-3 shadow-2xl backdrop-blur-lg">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setQuickSearchOpen(false);
                      navigate(`/search?q=${encodeURIComponent(quickQuery.trim())}`);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      placeholder="Search lotus, rotala, easy, foreground..."
                      className="flex-1 rounded-xl border border-[#CFE0D7] bg-white px-3 py-2 text-xs font-semibold text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#0B3B2E] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#0F513E]"
                    >
                      Go
                    </button>
                  </form>

                  {quickQuery.trim() ? (
                    <div className="mt-2.5 max-h-72 overflow-y-auto divide-y divide-[#EFF4F1]">
                      {liveMatches.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[#5A7569]">
                          No plants match "{quickQuery.trim()}"
                        </p>
                      ) : (
                        liveMatches.map((p) => (
                          <Link
                            key={p.id}
                            to={`/product/${p.id}/${p.slug}`}
                            onClick={() => setQuickSearchOpen(false)}
                            className="flex items-center justify-between gap-2.5 py-2 px-1.5 rounded-xl hover:bg-[#EFF7F3]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-[#0B3B2E]">{p.name}</p>
                              <p className="truncate text-[10px] text-[#5A7569]">
                                {p.category_name || 'Aquatic Plant'} • {p.difficulty || 'Easy'} •{' '}
                                {p.placement || 'Midground'}
                              </p>
                            </div>
                            <span className="shrink-0 text-xs font-extrabold text-[#0D5C46]">
                              {formatINR(p.effective_price ?? p.price)}
                            </span>
                          </Link>
                        ))
                      )}
                      <Link
                        to={`/search?q=${encodeURIComponent(quickQuery.trim())}`}
                        onClick={() => setQuickSearchOpen(false)}
                        className="mt-1 flex items-center justify-center gap-1 pt-2 text-xs font-extrabold text-[#0D5C46] hover:underline"
                      >
                        Full Search Results <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {['Lotus', 'Low Light', 'Easy', 'Combo', 'Anubias'].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setQuickQuery(chip)}
                          className="rounded-full border border-[#D5E2DB] bg-[#F4FAF7] px-2.5 py-1 text-[11px] font-bold text-[#0D5C46] hover:bg-[#E1F2EA]"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/cart"
              aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              className="neu-btn-primary relative flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-bold text-white"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F59E0B] px-1.5 text-[11px] font-extrabold text-[#11221B]">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Slide-out Drawer (like Rudraksha Aquatics compact drawer) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] px-4 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <MoonstarLogo size={36} className="shrink-0 rounded-lg shadow-xs" />
                <span className="font-display truncate text-sm font-bold text-[#0B3B2E]">{storeName}</span>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-[#4E695D] hover:bg-[#F1F6F3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#11221B] hover:bg-[#EFF7F3]"
              >
                <Store className="h-4 w-4 text-[#0D5C46]" />
                Home
              </Link>

              <div>
                <button
                  onClick={() => setMobileShopOpen((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-[#11221B] hover:bg-[#EFF7F3]"
                >
                  <span className="flex items-center gap-3">
                    <span>🌿</span> Shop Categories
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileShopOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobileShopOpen && (
                  <div className="mt-1 ml-4 space-y-0.5 border-l-2 border-[#DDECE4] pl-3">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => handleCategoryNav(cat.slug)}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#355246] hover:bg-[#EFF7F3]"
                      >
                        <span>{cat.emoji || '🌿'}</span>
                        <span className="truncate">{cat.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/catalog"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#11221B] hover:bg-[#EFF7F3]"
              >
                <span>📋</span>
                Full Catalog &amp; PDF Price List
              </Link>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  requestBlogVisit({ href: externalBlogHref, internalPath: '/blog', onNavigate: navigate });
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#11221B] hover:bg-[#EFF7F3]"
              >
                <BookOpen className="h-4 w-4 text-[#0D5C46]" />
                Aquascaping Blog &amp; Community
              </button>

              {account ? (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    signOutAccount();
                  }}
                  className="flex w-full items-center justify-between rounded-xl bg-[#ECFDF5] px-3 py-2.5 text-left text-sm font-extrabold text-[#15803D]"
                >
                  <span className="flex items-center gap-2.5">
                    <UserCheck className="h-4 w-4" />
                    Profile: {account.name}
                  </span>
                  <span className="text-[11px] underline">Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    openProfileAuth();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl bg-[#F2F8F5] px-3 py-2.5 text-left text-sm font-extrabold text-[#0B3B2E] hover:bg-[#E1F0E8]"
                >
                  <LogIn className="h-4 w-4 text-[#0D5C46]" />
                  Sign In Profile (Free)
                </button>
              )}

              <a
                href={waCommunityUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl bg-[#ECFDF5] px-3 py-2.5 text-sm font-extrabold text-[#15803D] hover:bg-[#DCFCE7]"
              >
                <MessageCircle className="h-4 w-4 text-[#16A34A]" />
                Join WhatsApp Community (Drops &amp; Discounts)
              </a>

              <Link
                to="/orders"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#11221B] hover:bg-[#EFF7F3]"
              >
                <Package className="h-4 w-4 text-[#0D5C46]" />
                My Orders / Track Order
              </Link>

              <Link
                to="/policy"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#11221B] hover:bg-[#EFF7F3]"
              >
                <span>📜</span> Shipping &amp; Store Policies
              </Link>

              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#15803D] hover:bg-[#ECFDF3]"
              >
                <MessageCircle className="h-4 w-4" />
                Contact on WhatsApp
              </a>

              {isLocalOwnerHost() && (
                <div className="pt-3 mt-3 border-t border-[#E6EFEA]">
                  <Link
                    to="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl bg-[#0B3B2E] px-3.5 py-2.5 text-sm font-bold text-white"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Store Admin (Add Products)
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
