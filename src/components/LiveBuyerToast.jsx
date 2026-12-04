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

// Natural human-paced relative timing spanning 5–59 mins (never robotic +2/+2 steps)
const REALISTIC_TIME_LABELS = [
  '6 mins ago',
  '11 mins ago',
  '14 mins ago',
  '18 mins ago',
  '23 mins ago',
  '29 mins ago',
  '37 mins ago',
  '44 mins ago',
  '52 mins ago',
  'within the last hour',
];

const DISMISS_SESSION_KEY = 'moonstar_social_proof_dismissed';

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateSocialEvent(activeProducts) {
  const product = activeProducts[randomInt(0, activeProducts.length - 1)];
  const roll = Math.random();

  if (roll < 0.42) {
    // Multi-buyer group purchase (2 to 6 buyers)
    const count = randomInt(2, 6);
    const cluster = CITY_CLUSTERS[randomInt(0, CITY_CLUSTERS.length - 1)];
    const ago = REALISTIC_TIME_LABELS[randomInt(1, REALISTIC_TIME_LABELS.length - 1)];
    return {
      kind: 'group',
      headline: `${count} aquascapers in ${cluster} ordered`,
      product,
      subline: `Verified prepaid orders • ${ago}`,
    };
  }

  if (roll < 0.72) {
    // Single named Indian buyer with organic 5–58 min gap
    const buyer = BUYER_NAMES[randomInt(0, BUYER_NAMES.length - 1)];
    const ago = REALISTIC_TIME_LABELS[randomInt(0, REALISTIC_TIME_LABELS.length - 1)];
    return {
      kind: 'single',
      headline: `${buyer.name} from ${buyer.city}, ${buyer.state} bought`,
      product,
      subline: `Verified prepaid order • ${ago}`,
    };
  }

  // Calm live interest / recent batch pulse
  const viewers = randomInt(3, 8);
  const windowMin = randomInt(15, 25);
  return {
    kind: 'browsing',
    headline: `${viewers} hobbyists checked out stocks in the last ${windowMin} mins`,
    product,
    subline: 'Popular live plant pick across India',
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

        // Stay visible calmly for 7.5s, then rest during a natural quiet gap (18s–36s)
        hideTimer = setTimeout(() => {
          setVisible(false);
          scheduleNext(randomInt(18000, 36000));
        }, 7500);
      }, initialDelayMs);
    };

    scheduleNext(randomInt(4000, 6500));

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
