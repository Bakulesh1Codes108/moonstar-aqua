import React, { useState } from 'react';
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
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink } from '../utils/whatsapp';

export default function Navbar() {
  const { settings, categories, activePromotions, cartCount } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shopDropOpen, setShopDropOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const storeName = settings.store_name || 'MOONSTAR AQUA';
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${storeName}, I would like to inquire about live aquatic plants!`
  );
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
      <header className="sticky top-0 z-40 border-b border-[#E3ECE7] bg-white/95 backdrop-blur-md">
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
                {freeAbove > 0 ? `, FREE from ₹${freeAbove}` : ''} • Prepaid Live-Arrival Guarantee
              </span>
            </>
          )}
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DDE7E1] bg-[#F6F9F7] text-[#11221B] hover:bg-[#EAF3EE] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 min-w-0 group">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B3B2E] to-[#157357] text-lg shadow-sm ring-1 ring-black/5">
                🌙
              </div>
              <div className="min-w-0">
                <p className="font-display line-clamp-2 text-xs font-bold leading-tight tracking-tight text-[#0B3B2E] sm:truncate sm:text-base">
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

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE0D5] bg-[#F2F8F5] px-3 py-1 text-xs font-bold text-[#0D5C46] hover:bg-[#E1F0E8]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Add Products / Admin
            </Link>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              title="Chat on WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4E8DC] bg-[#ECFDF3] text-[#15803D] transition hover:bg-[#DCFCE7]"
            >
              <MessageCircle className="h-5 w-5" />
            </a>

            <Link
              to="/search"
              title="Search plants"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDE7E1] bg-[#F6F9F7] text-[#11221B] transition hover:bg-[#EAF3EE]"
            >
              <Search className="h-5 w-5" />
            </Link>

            <Link
              to="/cart"
              aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              className="relative flex h-10 items-center gap-2 rounded-xl bg-[#0B3B2E] px-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0F513E]"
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
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B3B2E] text-base">
                  🪷
                </div>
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
            </div>
          </div>
        </div>
      )}
    </>
  );
}
