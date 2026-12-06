import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  MessageCircle,
  Mail,
  MapPin,
  Phone,
  Save,
  Trash2,
  ChevronDown,
  Tag,
  Star,
  ExternalLink,
} from 'lucide-react';
import { buildWhatsAppLink, formatINR } from '../utils/whatsapp';

const QUICK_TAGS = ['Kind & Polite', 'VIP Repeat', 'Mumbai Porter', 'Lotus Lover', 'Fragile Care', 'Bulk Buyer'];

export default function AdminCustomersTab({ customers, pin, storeName, onRefresh, showToast }) {
  const [query, setQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [newOpen, setNewOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    name: '',
    phone: '',
    email: '',
    address_line: '',
    city: '',
    state: '',
    pincode: '',
    tags: '',
    remarks: '',
    review_note: '',
    auth_platform: 'WhatsApp Direct',
    traffic_type: 'Human Verified',
  });
  const [drafts, setDrafts] = useState({});
  const [expandedOrdersId, setExpandedOrdersId] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const getDraft = (cust) =>
    drafts[cust.id] || {
      name: cust.name || '',
      phone: cust.phone || '',
      email: cust.email || '',
      address_line: cust.address_line || '',
      city: cust.city || '',
      state: cust.state || '',
      pincode: cust.pincode || '',
      tags: cust.tags || '',
      remarks: cust.remarks || '',
      review_note: cust.review_note || '',
      auth_platform: cust.auth_platform || 'WhatsApp Direct',
      traffic_type: cust.traffic_type || 'Human Verified',
    };

  const setDraftField = (cust, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [cust.id]: { ...getDraft(cust), [field]: value },
    }));
  };

  const toggleQuickTag = (cust, tagLabel) => {
    const current = String(getDraft(cust).tags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.includes(tagLabel);
    const next = exists ? current.filter((t) => t !== tagLabel) : [...current, tagLabel];
    setDraftField(cust, 'tags', next.join(', '));
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/customers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(newForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not save customer profile', 'error');
      return;
    }
    setNewForm({
      name: '',
      phone: '',
      email: '',
      address_line: '',
      city: '',
      state: '',
      pincode: '',
      tags: '',
      remarks: '',
      review_note: '',
    });
    setNewOpen(false);
    await onRefresh(pin);
    showToast('Customer profile saved!');
  };

  const handleSaveCustomer = async (cust) => {
    setSavingId(cust.id);
    try {
      const res = await fetch(`/api/admin/customers/${cust.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify(getDraft(cust)),
      });
      if (!res.ok) {
        const d = await res.json();
        showToast(d.error || 'Could not update customer', 'error');
      } else {
        await onRefresh(pin);
        showToast(`Saved profile & remarks for ${getDraft(cust).name}`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteCustomer = async (cust) => {
    if (!window.confirm(`Delete saved profile for "${cust.name}"? Past orders remain in Orders tab.`)) return;
    const res = await fetch(`/api/admin/customers/${cust.id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await onRefresh(pin);
      showToast('Customer profile removed');
    }
  };

  const filtered = customers.filter((c) => {
    if (platformFilter === 'ai') {
      if (!String(c.traffic_type || '').toLowerCase().includes('ai')) return false;
    } else if (platformFilter === 'community') {
      if (!c.whatsapp_community_joined) return false;
    } else if (platformFilter !== 'all') {
      if (String(c.auth_platform || 'WhatsApp Direct').toLowerCase() !== platformFilter) return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [c.name, c.phone, c.email, c.city, c.pincode, c.tags, c.remarks, c.review_note, c.auth_platform, c.traffic_type]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white p-4">
        <div>
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#0B3B2E]">
            <Users className="h-5 w-5 text-[#0D5C46]" />
            Saved Customer Profiles &amp; CRM
          </h2>
          <p className="text-xs text-[#587266]">
            Automatically saves mobile, email, address, order total &amp; past orders on every checkout. Add owner remarks, kind/tags &amp; reviews.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewOpen((v) => !v)}
          className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
        >
          <Plus className="h-4 w-4" />
          {newOpen ? 'Close Form' : 'Add Customer Profile'}
        </button>
      </div>

      {newOpen && (
        <form
          onSubmit={handleCreateCustomer}
          className="rounded-2xl border border-[#CBE0D5] bg-[#F4FAF7] p-5 space-y-3"
        >
          <h3 className="text-sm font-extrabold text-[#0B3B2E]">Save New / Walk-in Customer Profile</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              type="text"
              placeholder="Customer Name *"
              value={newForm.name}
              onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs font-semibold"
            />
            <input
              required
              type="tel"
              placeholder="Mobile Number *"
              value={newForm.phone}
              onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs font-semibold"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={newForm.email}
              onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Street Address"
              value={newForm.address_line}
              onChange={(e) => setNewForm({ ...newForm, address_line: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="City"
              value={newForm.city}
              onChange={(e) => setNewForm({ ...newForm, city: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Pincode"
              value={newForm.pincode}
              onChange={(e) => setNewForm({ ...newForm, pincode: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Customer Kind / Tags (e.g. Kind & Polite, VIP)"
              value={newForm.tags}
              onChange={(e) => setNewForm({ ...newForm, tags: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Owner Remarks (delivery / tank notes)"
              value={newForm.remarks}
              onChange={(e) => setNewForm({ ...newForm, remarks: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Customer Review / Feedback"
              value={newForm.review_note}
              onChange={(e) => setNewForm({ ...newForm, review_note: e.target.value })}
              className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#0B3B2E] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#0F513E]"
          >
            Save Profile
          </button>
        </form>
      )}

      {/* Search & Auth Platform / AI Signal Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative max-w-md flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#6F877B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, mobile, email, platform, tag or remarks..."
            className="w-full rounded-xl border border-[#D4E2DA] bg-white pl-10 pr-4 py-2 text-xs font-semibold focus:border-[#0D5C46] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'whatsapp direct', label: 'WhatsApp Direct' },
            { id: 'google', label: 'Google' },
            { id: 'telegram', label: 'Telegram' },
            { id: 'phone', label: 'Phone OTP' },
            { id: 'email', label: 'Email OTP' },
            { id: 'facebook', label: 'Facebook' },
            { id: 'community', label: '✓ WA Community' },
            { id: 'ai', label: '🤖 AI / Scripted' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPlatformFilter(f.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                platformFilter === f.id
                  ? 'bg-[#0B3B2E] text-white'
                  : 'border border-[#D4E2DA] bg-white text-[#355246] hover:bg-[#EFF7F3]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE7E1] bg-white p-10 text-center text-sm text-[#5A7569]">
          No customer profiles found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((cust) => {
            const draft = getDraft(cust);
            const pastOrders = cust.past_orders || [];
            const activeTags = String(draft.tags || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const waHref = buildWhatsAppLink(
              cust.phone,
              `Hi ${cust.name}, thank you for shopping with ${storeName}! Let us know if you need any plants or care tips.`
            );
            const isExpanded = expandedOrdersId === cust.id;

            return (
              <div
                key={cust.id}
                className="rounded-2xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-4"
              >
                {/* Header: Identity + Totals */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFF4F1] pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#0B3B2E]">{cust.name}</h3>
                      <span className="rounded-full bg-[#E6F2EC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0D5C46]">
                        {cust.total_orders || pastOrders.length} {(cust.total_orders || pastOrders.length) === 1 ? 'Order' : 'Orders'}
                      </span>
                      <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                        Total Spent: {formatINR(cust.total_spent || 0)}
                      </span>
                      {cust.email_verified ? (
                        <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                          ✓ Email Verified
                        </span>
                      ) : null}
                      {cust.marketing_email_optin ? (
                        <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-900">
                          📧 Marketing Opt-In
                        </span>
                      ) : null}
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-indigo-900">
                        Platform: {cust.auth_platform || 'WhatsApp Direct'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          String(cust.traffic_type || '').includes('AI')
                            ? 'bg-amber-100 text-amber-950'
                            : 'bg-[#F0FDF4] text-[#166534]'
                        }`}
                      >
                        {String(cust.traffic_type || '').includes('AI') ? '🤖 AI / Automated' : '👤 Human Verified'}
                      </span>
                      {cust.whatsapp_community_joined ? (
                        <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                          ✓ WA Community Joined
                        </span>
                      ) : cust.whatsapp_community_status === 'DISMISSED' ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                          WA Pop-In Later
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#436053]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#11221B]">
                        <Phone className="h-3.5 w-3.5 text-[#0D5C46]" />
                        {cust.phone}
                      </span>
                      {cust.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-[#0D5C46]" />
                          {cust.email}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#0D5C46]" />
                        {[cust.address_line, cust.city, cust.state, cust.pincode].filter(Boolean).join(', ') || 'No address'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Customer
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomer(cust)}
                      aria-label={`Delete customer profile ${cust.name}`}
                      className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Quick Kind / Type Tags */}
                <div className="space-y-1.5">
                  <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#5A7569]">
                    <Tag className="h-3 w-3" /> Customer Kind &amp; Tags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TAGS.map((tag) => {
                      const active = activeTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleQuickTag(cust, tag)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? 'border-[#0D5C46] bg-[#0D5C46] text-white'
                              : 'border-[#DCE7E1] bg-[#F7FAF8] text-[#355246] hover:bg-[#E6F2EC]'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Editable Email, Address, Tags, Remarks & Review */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#355246]">Email Address</label>
                    <input
                      type="email"
                      value={draft.email}
                      onChange={(e) => setDraftField(cust, 'email', e.target.value)}
                      placeholder="customer@email.com"
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-bold text-[#355246]">Delivery Address</label>
                    <input
                      type="text"
                      value={draft.address_line}
                      onChange={(e) => setDraftField(cust, 'address_line', e.target.value)}
                      placeholder="Street / Landmark"
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-[#355246]">Custom Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={draft.tags}
                      onChange={(e) => setDraftField(cust, 'tags', e.target.value)}
                      placeholder="Kind & Polite, Repeat Buyer"
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#355246]">Authenticated Platform Tag</label>
                    <select
                      value={draft.auth_platform}
                      onChange={(e) => setDraftField(cust, 'auth_platform', e.target.value)}
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 font-semibold"
                    >
                      <option value="WhatsApp Direct">WhatsApp Direct</option>
                      <option value="google">Google Account</option>
                      <option value="telegram">Telegram Bot</option>
                      <option value="phone">Phone OTP</option>
                      <option value="email">Email OTP</option>
                      <option value="facebook">Facebook Account</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-[#355246]">Operator Check (Human vs Direct AI)</label>
                    <select
                      value={draft.traffic_type}
                      onChange={(e) => setDraftField(cust, 'traffic_type', e.target.value)}
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 font-semibold"
                    >
                      <option value="Human Verified">Human Verified</option>
                      <option value="AI Agent / Automated">AI Agent / Automated</option>
                      <option value="API Client">API Client</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#355246]">Owner Remarks &amp; Preferences</label>
                    <textarea
                      rows={2}
                      value={draft.remarks}
                      onChange={(e) => setDraftField(cust, 'remarks', e.target.value)}
                      placeholder="e.g., Prefers Saturday morning delivery, polite regular customer..."
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 font-bold text-[#355246]">
                      <Star className="h-3.5 w-3.5 text-[#D97706]" />
                      Customer Review / Experience Tagged
                    </label>
                    <textarea
                      rows={2}
                      value={draft.review_note}
                      onChange={(e) => setDraftField(cust, 'review_note', e.target.value)}
                      placeholder="e.g., 5/5 Loved lotus tuber sprouting, shared unboxing video..."
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
                    />
                    {Array.isArray(cust.review_media_urls) && cust.review_media_urls.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {cust.review_media_urls.map((m, idx) => (
                          <a
                            key={idx}
                            href={m.url}
                            target="_blank"
                            rel="noreferrer"
                            className="h-12 w-12 overflow-hidden rounded-lg border border-[#D4E2DA] block"
                            title="Open customer submitted photo/video"
                          >
                            {m.type === 'video' ? (
                              <video src={m.url} muted className="h-full w-full object-cover" />
                            ) : (
                              <img src={m.url} alt="" className="h-full w-full object-cover" />
                            )}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setExpandedOrdersId(isExpanded ? null : cust.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3.5 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#EAF3EE]"
                  >
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    {isExpanded ? 'Hide' : 'View'} Past Orders ({pastOrders.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveCustomer(cust)}
                    disabled={savingId === cust.id}
                    className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingId === cust.id ? 'Saving...' : 'Save Remarks & Profile'}
                  </button>
                </div>

                {isExpanded && (
                  <div className="rounded-xl border border-[#E5ECE8] bg-[#FAFDFB] p-3.5 space-y-2">
                    {pastOrders.length === 0 ? (
                      <p className="text-xs text-[#5A7569]">No orders placed yet for this number.</p>
                    ) : (
                      pastOrders.map((o) => (
                        <div
                          key={o.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5ECE8] bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-extrabold text-[#0B3B2E]">
                              #{o.order_number} • {formatINR(o.grand_total)}
                              <span className="ml-2 font-semibold text-[#5A7569]">({o.order_status})</span>
                            </p>
                            <p className="text-[11px] text-[#587266]">
                              {(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')} • {o.created_at}
                            </p>
                          </div>
                          <Link
                            to={`/order-status/${o.short_code}`}
                            className="inline-flex items-center gap-1 font-bold text-[#0D5C46] hover:underline"
                          >
                            View Bill <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
