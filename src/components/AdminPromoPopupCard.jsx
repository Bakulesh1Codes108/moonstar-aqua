import React from 'react';
import { Flame, Gift, Save, Sparkles, Timer } from 'lucide-react';

const POPUP_TEMPLATES = {
  flash: {
    promo_popup_type: 'flash',
    promo_popup_badge: '⚡ FLASH DISCOUNT • LIMITED TIME',
    promo_popup_title: 'Flash Nursery Sale — Extra 10% OFF Best Sellers!',
    promo_popup_subtitle:
      'Auto-applied in cart • Fresh healthy stock shipped PAN India with Live-Arrival Guarantee.',
    promo_popup_offer_code: 'FLASH 10% OFF',
    promo_popup_cta_label: 'Shop Flash Sale →',
  },
  seasonal: {
    promo_popup_type: 'seasonal',
    promo_popup_badge: '🌿 MONSOON & SEASONAL SALE',
    promo_popup_title: 'Seasonal Aquascape Drop — Fresh Nursery Lotuses & Stems!',
    promo_popup_subtitle:
      'Freshly harvested underwater flora, Anubias & pre-sprouted lotus tubers ready to ship.',
    promo_popup_offer_code: 'SEASONAL DROP',
    promo_popup_cta_label: 'Browse Seasonal Stock →',
  },
  festival: {
    promo_popup_type: 'festival',
    promo_popup_badge: '🪔 FESTIVAL SPECIAL OFFER',
    promo_popup_title: 'Festival Aquascape Celebration — Up to 45% OFF Combos!',
    promo_popup_subtitle:
      'Celebrate with planted tank starter packs, lotus tubs & bonus floaters on WhatsApp orders.',
    promo_popup_offer_code: 'FESTIVAL OFFER',
    promo_popup_cta_label: 'Grab Festival Deal →',
  },
};

/**
 * Admin-only controls for the front-of-website Flash Discount / Seasonal / Festival popup.
 */
export default function AdminPromoPopupCard({
  adminSettings,
  setAdminSettings,
  onSaveSettings,
  promotions = [],
}) {
  const applyTemplate = (key) => {
    const tpl = POPUP_TEMPLATES[key];
    if (!tpl) return;
    setAdminSettings({ ...adminSettings, promo_popup_enabled: 'true', ...tpl });
  };

  const applyFromOffer = (pr) => {
    setAdminSettings({
      ...adminSettings,
      promo_popup_enabled: 'true',
      promo_popup_type: Number(pr.discount_percent) >= 15 ? 'festival' : 'flash',
      promo_popup_badge: `🎉 ${pr.badge_text || 'SPECIAL OFFER'}`,
      promo_popup_title: `${pr.title}${Number(pr.discount_percent) > 0 ? ` — ${pr.discount_percent}% OFF` : ''}`,
      promo_popup_subtitle: pr.subtitle || 'Auto-applied on eligible products • Moisture-locked PAN India delivery.',
      promo_popup_offer_code: Number(pr.discount_percent) > 0 ? `${pr.discount_percent}% OFF AUTO` : 'LIVE OFFER',
      promo_popup_cta_label: 'Shop Offer Now →',
    });
  };

  const isEnabled = String(adminSettings.promo_popup_enabled || 'false') === 'true';

  return (
    <form
      onSubmit={onSaveSettings}
      className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 lg:col-span-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE8] pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B3B2E] flex items-center gap-2">
            <Timer className="h-5 w-5 text-[#D97706]" />
            Front Website Timed Promo Popup (Admin-Only Control)
          </h2>
          <p className="text-xs text-[#587266]">
            Shows a minimisable &amp; cancellable Flash Discount, Seasonal Sale, or Festival popup in front of visitors after your chosen landing delay (default 180s = 3 mins).
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBE0D5] bg-[#F2F8F5] px-3.5 py-2 text-xs font-extrabold text-[#0B3B2E]">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) =>
              setAdminSettings({ ...adminSettings, promo_popup_enabled: e.target.checked ? 'true' : 'false' })
            }
            className="h-4 w-4 accent-[#0D5C46]"
          />
          {isEnabled ? '● Popup Enabled on Storefront' : 'Popup Disabled'}
        </label>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-extrabold text-[#355246]">Quick Presets:</span>
        <button
          type="button"
          onClick={() => applyTemplate('flash')}
          className="inline-flex items-center gap-1 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] px-3 py-1.5 text-[11px] font-extrabold text-[#C2410C] hover:bg-[#FFEDD5]"
        >
          <Flame className="h-3.5 w-3.5" /> Flash Discount
        </button>
        <button
          type="button"
          onClick={() => applyTemplate('seasonal')}
          className="inline-flex items-center gap-1 rounded-xl border border-[#86EFAC] bg-[#ECFDF5] px-3 py-1.5 text-[11px] font-extrabold text-[#15803D] hover:bg-[#DCFCE7]"
        >
          <Sparkles className="h-3.5 w-3.5" /> Seasonal Sale
        </button>
        <button
          type="button"
          onClick={() => applyTemplate('festival')}
          className="inline-flex items-center gap-1 rounded-xl border border-[#D8B4FE] bg-[#FAF5FF] px-3 py-1.5 text-[11px] font-extrabold text-[#7E22CE] hover:bg-[#F3E8FF]"
        >
          <Gift className="h-3.5 w-3.5" /> Festival Sale
        </button>
        {promotions.slice(0, 2).map((pr) => (
          <button
            key={pr.id}
            type="button"
            onClick={() => applyFromOffer(pr)}
            className="rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-1.5 text-[11px] font-bold text-[#0D5C46] hover:bg-[#EFF7F3]"
          >
            Load: {pr.title}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Campaign Style</label>
          <select
            value={adminSettings.promo_popup_type || 'flash'}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_type: e.target.value })}
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs font-bold"
          >
            <option value="flash">⚡ Flash Discount (Amber/Red)</option>
            <option value="seasonal">🌿 Seasonal Sale (Aqua/Green)</option>
            <option value="festival">🪔 Festival Offer (Festive Gold)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">
            Delay After Landing (seconds)
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              max="3600"
              value={adminSettings.promo_popup_delay_seconds ?? '180'}
              onChange={(e) =>
                setAdminSettings({ ...adminSettings, promo_popup_delay_seconds: e.target.value })
              }
              className="w-24 rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs font-extrabold"
            />
            {[
              { label: '5s', val: '5' },
              { label: '1m', val: '60' },
              { label: '3m', val: '180' },
              { label: '5m', val: '300' },
            ].map((p) => (
              <button
                key={p.val}
                type="button"
                onClick={() => setAdminSettings({ ...adminSettings, promo_popup_delay_seconds: p.val })}
                className={`rounded-lg px-2 py-1.5 text-[10px] font-extrabold ${
                  String(adminSettings.promo_popup_delay_seconds ?? '180') === p.val
                    ? 'bg-[#0B3B2E] text-white'
                    : 'border border-[#D4E2DA] text-[#587266]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">
            Cooldown After Cancel (minutes, 0 = once)
          </label>
          <input
            type="number"
            min="0"
            max="180"
            value={adminSettings.promo_popup_cooldown_minutes ?? '15'}
            onChange={(e) =>
              setAdminSettings({ ...adminSettings, promo_popup_cooldown_minutes: e.target.value })
            }
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs font-bold"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Offer Tag / Promo Note</label>
          <input
            type="text"
            value={adminSettings.promo_popup_offer_code || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_offer_code: e.target.value })}
            placeholder="e.g. DIWALI15 or AUTO 10% OFF"
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs font-bold"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Top Badge Text</label>
          <input
            type="text"
            value={adminSettings.promo_popup_badge || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_badge: e.target.value })}
            placeholder="⚡ FLASH DISCOUNT • LIMITED TIME"
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-xs font-bold"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Popup Title</label>
          <input
            type="text"
            value={adminSettings.promo_popup_title || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_title: e.target.value })}
            placeholder="Flash Nursery Sale — Extra 10% OFF!"
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-xs font-semibold"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-[#355246]">Popup Description</label>
        <textarea
          rows={2}
          value={adminSettings.promo_popup_subtitle || ''}
          onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_subtitle: e.target.value })}
          placeholder="Offer details, free shipping threshold, or live plant stock notice..."
          className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-xs"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Button Text</label>
          <input
            type="text"
            value={adminSettings.promo_popup_cta_label || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_cta_label: e.target.value })}
            placeholder="Shop Flash Sale →"
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs font-bold"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Button Destination Link</label>
          <input
            type="text"
            value={adminSettings.promo_popup_cta_link || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_cta_link: e.target.value })}
            placeholder="/#catalog-start or /catalog"
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Optional Start Date &amp; Time</label>
          <input
            type="datetime-local"
            value={adminSettings.promo_popup_start_at || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_start_at: e.target.value })}
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#355246]">Optional End Countdown</label>
          <input
            type="datetime-local"
            value={adminSettings.promo_popup_end_at || ''}
            onChange={(e) => setAdminSettings({ ...adminSettings, promo_popup_end_at: e.target.value })}
            className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-[#587266]">
          Visitors can only <strong>Minimize</strong> (to a corner pill) or <strong>Cancel</strong> the popup — only you can edit it here in Admin.
        </p>
        <button
          type="submit"
          className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold text-white"
        >
          <Save className="h-4 w-4" />
          Save Front Popup Settings
        </button>
      </div>
    </form>
  );
}
