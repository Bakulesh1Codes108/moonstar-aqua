import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const INDIAN_BUYERS = [
  { name: 'Ritu', city: 'Mumbai', state: 'Maharashtra', ago: '2 mins ago' },
  { name: 'Sita', city: 'Pune', state: 'Maharashtra', ago: '4 mins ago' },
  { name: 'Aarav', city: 'Bengaluru', state: 'Karnataka', ago: '6 mins ago' },
  { name: 'Priya', city: 'Hyderabad', state: 'Telangana', ago: '8 mins ago' },
  { name: 'Ananya', city: 'Kochi', state: 'Kerala', ago: '11 mins ago' },
  { name: 'Rohan', city: 'New Delhi', state: 'Delhi', ago: '13 mins ago' },
  { name: 'Kavya', city: 'Chennai', state: 'Tamil Nadu', ago: '15 mins ago' },
  { name: 'Vikram', city: 'Ahmedabad', state: 'Gujarat', ago: '18 mins ago' },
  { name: 'Sneha', city: 'Kolkata', state: 'West Bengal', ago: '21 mins ago' },
  { name: 'Karthik', city: 'Surat', state: 'Gujarat', ago: '24 mins ago' },
  { name: 'Pooja', city: 'Jaipur', state: 'Rajasthan', ago: '27 mins ago' },
  { name: 'Arjun', city: 'Thane', state: 'Maharashtra', ago: '30 mins ago' },
];

export default function LiveBuyerToast() {
  const { products } = useStore();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(false);
  const [idx, setIdx] = useState(0);

  const activeProducts = useMemo(
    () => products.filter((p) => p.in_stock && !p.is_frozen),
    [products]
  );

  useEffect(() => {
    if (dismissed || activeProducts.length === 0) return;
    const timer = setInterval(() => {
      setIdx((prev) => prev + 1);
    }, 8500);
    return () => clearInterval(timer);
  }, [dismissed, activeProducts.length]);

  if (dismissed || activeProducts.length === 0) return null;
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/cart')) return null;

  const buyer = INDIAN_BUYERS[idx % INDIAN_BUYERS.length];
  const product = activeProducts[idx % activeProducts.length];

  return (
    <aside
      aria-live="polite"
      aria-label="Recent customer activity"
      className="print:hidden fixed bottom-20 right-4 z-30 max-w-xs sm:bottom-5 sm:right-5"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-[#CBE0D5] bg-white/95 p-3.5 shadow-xl backdrop-blur-md">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3B2E] text-white">
          <ShoppingBag className="h-4 w-4 text-[#FBBF24]" />
        </div>

        <div className="min-w-0 flex-1 text-xs">
          <p className="font-bold text-[#11221B] leading-snug">
            <span className="text-[#0D5C46]">{buyer.name}</span> from{' '}
            <span className="font-extrabold">{buyer.city}, {buyer.state}</span> is buying
          </p>
          <Link
            to={`/product/${product.id}/${product.slug}`}
            className="mt-0.5 block truncate font-extrabold text-[#0B3B2E] hover:underline"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 text-[10px] font-semibold text-[#5A7569]">
            Verified prepaid order • {buyer.ago}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss buyer notification"
          className="rounded-lg p-1 text-[#879E93] hover:bg-[#EFF5F1] hover:text-[#11221B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
}
