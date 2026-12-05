import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function PolicyPage() {
  const { settings } = useStore();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'shipping');
  const storeName = settings.store_name || 'MoonStar Cart Aqua';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-[#0B3B2E] sm:text-3xl">Store Policies</h1>
      <p className="mt-1 text-sm text-[#587266]">{storeName}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {[
          { id: 'shipping', label: 'Shipping & Payment Policy' },
          { id: 'terms', label: 'Terms & Conditions' },
          { id: 'privacy', label: 'Privacy Policy' },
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

      <div className="mt-5 rounded-3xl border border-[#DCE7E1] bg-white p-6 text-sm leading-relaxed text-[#2C463B] shadow-xs space-y-4">
        {tab === 'shipping' && (
          <>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Shipping &amp; Payment Policy</h2>
            <p>
              We ship live aquatic plants, bowl lotus tubers, shrimp habitats, and aquarium nutrition across India.
              Orders are freshly harvested, moisture-sealed, and dispatched within 48 business hours (Monday–Thursday
              to avoid weekend courier delays).
            </p>
            <p>
              <strong>Estimated Delivery:</strong> 4–7 business days depending on destination pincode.
            </p>
            <p>
              <strong>Payment Methods (WhatsApp Bill &amp; Owner UPI Collection):</strong> Because live aquatic plants rarely survive returned
              Cash-on-Delivery parcels, all orders are prepaid. After checkout, your complete itemized bill, name, phone number &amp; delivery
              address are sent directly to our WhatsApp desk (<strong>{settings.phone_number || '9619001470'}</strong>), where we share our personal UPI ID directly in chat to complete payment.
            </p>
            <p>
              <strong>Live Arrival Guarantee (3-Step Claim):</strong> Record one continuous unboxing video within 12
              hours of delivery and send it on our WhatsApp ({settings.phone_number || '9619001470'}) for a prompt
              replacement or store credit.
            </p>
          </>
        )}

        {tab === 'terms' && (
          <>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Terms &amp; Conditions</h2>
            <p>
              All live plants are natural nursery-grown specimens; slight variations in leaf size, submerged/emersed
              foliage form, or tuber sprouting stage are normal and healthy.
            </p>
            <p>
              Orders confirmed via WhatsApp or UPI payment are packed strictly in order of payment verification.
            </p>
          </>
        )}

        {tab === 'privacy' && (
          <>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Privacy Policy</h2>
            <p>
              Customer details (name, WhatsApp mobile number, and delivery address) are used solely to pack, dispatch,
              and deliver your aquarium orders and share WhatsApp order status updates. We never sell or share
              customer contact information with third parties.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
