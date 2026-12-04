import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Users, Eye, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const BUYER_NAMES = [
  { name: 'Ritu', city: 'Mumbai', state: 'Maharashtra' },
  { name: 'Sita', city: 'Pune', state: 'Maharashtra' },
  { name: 'Aarav', city: 'Bengaluru', state: 'Karnataka' },
  { name: 'Priya', city: 'Hyderabad', state: 'Telangana' },
  { name: 'Ananya', city: 'Kochi', state: 'Kerala' },
  { name: 'Rohan', city: 'New Delhi', state: 'Delhi' },
  { name: 'Kavya', city: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Vikram', city: 'Ahmedabad', state: 'Gujarat' },
  { name: 'Sneha', city: 'Kolkata', state: 'West Bengal' },
  { name: 'Karthik', city: 'Surat', state: 'Gujarat' },
  { name: 'Pooja', city: 'Jaipur', state: 'Rajasthan' },
  { name: 'Arjun', city: 'Thane', state: 'Maharashtra' },
];

const CITY_CLUSTERS = [
  'Mumbai & Pune',
  'Bengaluru & Mysuru',
  'Hyderabad & Vijayawada',
  'Thane & Navi Mumbai',
  'Chennai & Coimbatore',
  'Kochi & Thrissur',
  'Delhi NCR',
  'Ahmedabad & Surat',
];

const LIVE_TIME_LABELS = [
  'just now',
  '3 mins ago',
  '7 mins ago',
  '12 mins ago',
  '17 mins ago',
  '22 mins ago',
  '29 mins ago',
  '36 mins ago',
  '44 mins ago',
  '54 mins ago',
  'within the last hour',
];

const DISMISS_SESSION_KEY = 'moonstar_social_proof_dismissed';

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickDistinctBuyers(count) {
  const pool = [...BUYER_NAMES];
  const picked = [];
  while (picked.length < count && pool.length > 0) {
    const idx = randomInt(0, pool.length - 1);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

function generateSocialEvent(activeProducts) {
  const product = activeProducts[randomInt(0, activeProducts.length - 1)];
  const roll = Math.random();

  if (roll < 0.34) {
    // Pattern 1: All 3 buyers grouped together in ONE single notification randomly
    const trio = pickDistinctBuyers(3);
    const ago = LIVE_TIME_LABELS[randomInt(1, LIVE_TIME_LABELS.length - 1)];
    return {
      kind: 'group',
      headline: `${trio[0].name} (${trio[0].city}), ${trio[1].name} (${trio[1].city}) & ${trio[2].name} (${trio[2].city}) bought`,
      product,
      subline: `3 verified prepaid orders • ${ago}`,
    };
  }

  if (roll < 0.64) {
    // Pattern 2: Random number of people buying across city clusters
    const count = randomInt(2, 6);
    const cluster = CITY_CLUSTERS[randomInt(0, CITY_CLUSTERS.length - 1)];
    const ago = LIVE_TIME_LABELS[randomInt(0, LIVE_TIME_LABELS.length - 1)];
    return {
      kind: 'group',
      headline: `${count} aquascapers in ${cluster} ordered`,
      product,
      subline: `Verified prepaid orders • ${ago}`,
    };
  }

  if (roll < 0.88) {
    // Pattern 3: Single real-time buyer
    const buyer = BUYER_NAMES[randomInt(0, BUYER_NAMES.length - 1)];
    const ago = LIVE_TIME_LABELS[randomInt(0, LIVE_TIME_LABELS.length - 1)];
    return {
      kind: 'single',
      headline: `${buyer.name} from ${buyer.city}, ${buyer.state} bought`,
      product,
      subline: `Verified prepaid order • ${ago}`,
    };
  }

  // Pattern 4: Live recent browsing momentum
  const viewers = randomInt(3, 8);
  const windowMin = randomInt(14, 26);
  return {
    kind: 'browsing',
    headline: `${viewers} people picked live plants in the last ${windowMin} mins`,
    product,
    subline: 'Real-time store activity',
  };
}

export default function LiveBuyerToast() {
  const { products } = useStore();
  const location = useLocation();

  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [visible, setVisible] = useState(false);
  const [event, setEvent] = useState(null);

  const activeProducts = useMemo(
    () => products.filter((p) => p.in_stock && !p.is_frozen),
    [products]
  );

  useEffect(() => {
    if (dismissed || activeProducts.length === 0) return;

    let showTimer;
    let hideTimer;

    const scheduleNext = (initialDelayMs) => {
      showTimer = setTimeout(() => {
        setEvent(generateSocialEvent(activeProducts));
        setVisible(true);

        // One notification at a time for 6.5–8s, then random quiet pause (14–32s)
        hideTimer = setTimeout(() => {
          setVisible(false);
          scheduleNext(randomInt(14000, 32000));
        }, randomInt(6500, 8000));
      }, initialDelayMs);
    };

    scheduleNext(randomInt(3000, 5500));

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [dismissed, activeProducts]);

  const handleDismiss = () => {
    setDismissed(true);
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  if (dismissed || !visible || !event || activeProducts.length === 0) return null;
  if (
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/cart') ||
    location.pathname.startsWith('/catalog')
  ) {
    return null;
  }

  const Icon =
    event.kind === 'group' ? Users : event.kind === 'browsing' ? Eye : ShoppingBag;

  return (
    <aside
      aria-live="polite"
      aria-label="Recent customer activity"
      className="print:hidden fixed bottom-20 left-4 z-30 max-w-xs sm:bottom-5 sm:left-5 transition-all duration-300"
    >
      <div className="flex items-start gap-3 rounded-2xl glass-card p-3.5 shadow-xl">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3B2E] text-white">
          <Icon className="h-4 w-4 text-[#FBBF24]" />
        </div>

        <div className="min-w-0 flex-1 text-xs">
          <p className="font-bold text-[#11221B] leading-snug">{event.headline}</p>
          <Link
            to={`/product/${event.product.id}/${event.product.slug}`}
            className="mt-0.5 block truncate font-extrabold text-[#0B3B2E] hover:underline"
          >
            {event.product.name}
          </Link>
          <p className="mt-0.5 text-[10px] font-semibold text-[#5A7569]">{event.subline}</p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss buyer notification"
          className="rounded-lg p-1 text-[#879E93] hover:bg-[#EFF5F1] hover:text-[#11221B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>
  );
}
