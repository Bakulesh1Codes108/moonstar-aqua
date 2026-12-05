import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, Trash2, Download } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function PolicyPage() {
  const { settings, showToast } = useStore();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'shipping');
  const [dpdpPhone, setDpdpPhone] = useState('');
  const [dpdpEmail, setDpdpEmail] = useState('');
  const [dpdpDetails, setDpdpDetails] = useState('');
  const [dpdpResult, setDpdpResult] = useState(null);
  const [dpdpLoading, setDpdpLoading] = useState(false);

  const storeName = settings.store_name || 'MoonStar Cart Aqua';

  const handleDpdpSubmit = async (requestType) => {
    setDpdpLoading(true);
    setDpdpResult(null);
    try {
      const res = await fetch('/api/dpdp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: dpdpPhone,
          email: dpdpEmail,
          request_type: requestType,
          details: dpdpDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not process request', 'error');
      } else {
        setDpdpResult(data);
        showToast(data.message);
      }
    } finally {
      setDpdpLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-[#0B3B2E] sm:text-3xl">Store Policies &amp; DPDP Compliance</h1>
      <p className="mt-1 text-sm text-[#587266]">{storeName}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {[
          { id: 'shipping', label: 'Shipping & Payment' },
          { id: 'livestock', label: 'Live Fishes, Shrimps & Snails' },
          { id: 'dpdp', label: 'India DPDP 2023 Rights' },
          { id: 'terms', label: 'Terms & Conditions' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
              tab === t.id
                ? 'bg-[#0B3B2E] text-white'
                : 'border border-[#DCE7E1] bg-white text-[#2E4A3E] hover:bg-[#EFF7F3]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-3xl glass-card p-6 text-sm leading-relaxed text-[#2C463B] space-y-4">
        {tab === 'shipping' && (
          <>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Shipping &amp; Payment Policy</h2>
            <p>
              We ship live aquatic plants, bowl lotus tubers, fishes, dwarf shrimps, snails, and aquarium essentials
              across India. Live flora dispatches Mon–Thu &amp; Sat; live fauna ships Mon–Wed to prevent weekend delays.
            </p>
            <p>
              <strong>Estimated Delivery:</strong> Mumbai Same-Day Porter or 1–5 business days PAN-India depending on destination pincode.
            </p>
            <p>
              <strong>Payment Methods (WhatsApp Bill &amp; Owner UPI Collection):</strong> Because live aquatic species rarely survive
              returned Cash-on-Delivery parcels, orders are prepaid. After checkout, your itemized bill, name, phone number &amp; delivery
              address are sent directly to our WhatsApp desk (<strong>{settings.phone_number || '9619001470'}</strong>), where we share our personal UPI ID in chat with <strong>0% gateway fees</strong>.
            </p>
            <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs leading-relaxed text-[#0C4A6E] space-y-1.5">
              <p className="font-extrabold">India Domestic &amp; Dubai / UAE / Qatar Regional Compliance:</p>
              <p>
                • <strong>India Domestic (Shiprocket / Air / Porter):</strong> Dry supplies, fertilizers &amp; inert caves ship via Shiprocket partners; delicate live plants ship Mon–Thu &amp; Sat via Express Air or Mumbai Same-Day Porter. Only domesticated non-prohibited aquarium species compliant with India's Wildlife Protection Act are sold.
              </p>
              <p>
                • <strong>Dubai (UAE), Abu Dhabi, Sharjah &amp; Qatar NRIs:</strong> NRIs in GCC can place orders seamlessly on WhatsApp for <strong>family delivery inside India</strong> (via NRE/NRO UPI) or inquire about non-live dry aquascaping goods. Cross-border export of live plants, soil, fishes, or shrimps into UAE (MOCCAE) or Qatar legally requires official destination Import Permits &amp; India PQIS Phytosanitary / Health certificates.
              </p>
            </div>
          </>
        )}

        {tab === 'livestock' && (
          <>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">
              {settings.checkout_live_terms_title || 'Live Fishes, Shrimps, Snails & Aquatic Plants — Terms & Conditions'}
            </h2>
            <div className="whitespace-pre-line rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 text-xs leading-relaxed">
              {settings.checkout_live_terms_text ||
                'Record 1 continuous unboxing video from the sealed outer shipping label and share promptly on WhatsApp (9619001470). Drip-acclimate livestock cleanly before introducing to cycled water.'}
            </div>
          </>
        )}

        {tab === 'dpdp' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#15803D]" />
              <h2 className="font-display text-lg font-bold text-[#0B3B2E]">
                India Digital Personal Data Protection Act (DPDPA 2023)
              </h2>
            </div>

            <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-4 text-xs leading-relaxed text-[#143326]">
              {settings.dpdp_grievance_text ||
                'We collect your Name, Mobile Number, Email & Delivery Address solely for billing, delivery & order history, with explicit consent and zero third-party data selling.'}
            </div>

            <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B3B2E]">
                Exercise Your Data Principal Rights
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="tel"
                  placeholder="Registered 10-digit Mobile"
                  value={dpdpPhone}
                  onChange={(e) => setDpdpPhone(e.target.value)}
                  className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  placeholder="Or Registered Email"
                  value={dpdpEmail}
                  onChange={(e) => setDpdpEmail(e.target.value)}
                  className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Correction / Deletion note (optional)"
                value={dpdpDetails}
                onChange={(e) => setDpdpDetails(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={dpdpLoading}
                  onClick={() => handleDpdpSubmit('ACCESS')}
                  className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  View My Saved Data
                </button>
                <button
                  type="button"
                  disabled={dpdpLoading}
                  onClick={() => handleDpdpSubmit('ERASURE')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs font-extrabold text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Request Data Erasure
                </button>
              </div>

              {dpdpResult && (
                <div className="rounded-xl border border-[#CBE0D5] bg-white p-3 text-xs space-y-1">
                  <p className="font-bold text-[#0B3B2E]">{dpdpResult.message}</p>
                  {dpdpResult.customer_data && (
                    <pre className="mt-1 overflow-x-auto rounded bg-[#F7FAF8] p-2 text-[11px]">
                      {JSON.stringify(dpdpResult.customer_data, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'terms' && (
          <>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">General Terms &amp; Conditions</h2>
            <p>
              All live plants, fishes, shrimps, and snails are inspected prior to moisture-locked oxygenated packing.
              Minor color or leaf size variations are natural.
            </p>
            <p>Orders verified on WhatsApp are dispatched strictly in confirmation sequence.</p>
          </>
        )}
      </div>
    </div>
  );
}
