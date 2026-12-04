import React, { useId } from 'react';

export default function MoonstarLogo({ size = 40, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const tileId = `ms-tile-${uid}`;
  const glowId = `ms-glow-${uid}`;
  const oceanId = `ms-ocean-${uid}`;
  const splashId = `ms-splash-${uid}`;
  const starId = `ms-star-${uid}`;
  const bodyId = `ms-body-${uid}`;
  const finId = `ms-fin-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={tileId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F0F8FF" />
          <stop offset="100%" stopColor="#DCECF9" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={oceanId} x1="0.3" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="32%" stopColor="#10B981" />
          <stop offset="68%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#08285E" />
        </linearGradient>
        <linearGradient id={splashId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0C4A6E" />
        </linearGradient>
        <linearGradient id={starId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={bodyId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="42%" stopColor="#F97316" />
          <stop offset="82%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>
        <linearGradient id={finId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#991B1B" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="16" fill={`url(#${tileId})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        fill="none"
        stroke="#93C5FD"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />

      <circle cx="33.5" cy="19.5" r="10.5" fill={`url(#${glowId})`} />

      <path
        d="M33.5 12.2 L35.4 16.5 L40 17 L36.6 20 L37.5 24.5 L33.5 22.1 L29.5 24.5 L30.4 20 L27 17 L31.6 16.5 Z"
        fill={`url(#${starId})`}
      />

      <path
        d="M37 7.5 C21 9 10.5 22 11 36.8 C11.5 50.5 23.2 57.5 38 55.5 C46.5 54.3 53 48.2 55 40.5 C49.5 46.8 41 49.5 32.5 48 C22.5 46.2 17 37.5 18 28.5 C19 19 26.8 11 37 7.5 Z"
        fill={`url(#${oceanId})`}
      />
      <path
        d="M34 9 C21.5 12 13.5 22.8 14 35 C14.3 42.5 18 48.5 23.5 52"
        fill="none"
        stroke="#A7F3D0"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      <path
        d="M20 35 C20.5 42.5 26 47.5 33.5 47.5 C38.5 47.5 43.2 45.2 46.8 42 C41.5 43.5 36.2 43 32 40.5 C27 37.5 23.5 34.5 20 35 Z"
        fill={`url(#${splashId})`}
        fillOpacity="0.88"
      />
      <circle cx="22.8" cy="31.2" r="1.4" fill="#0284C7" />
      <circle cx="25.2" cy="27.8" r="1" fill="#38BDF8" />
      <circle cx="48.5" cy="40" r="1.3" fill="#0EA5E9" />
      <circle cx="45" cy="44.2" r="0.95" fill="#7DD3FC" />

      <path
        d="M30.5 41.2 C25.5 45.5 22 47 21 44.5 C23.8 43 26.2 41 28 39.2 C25 39 22.8 38.2 22.5 36 C25.5 36.8 28.5 38 30.8 39.5 Z"
        fill={`url(#${finId})`}
      />
      <path
        d="M34 29.8 C34.8 25 38.8 22.8 42.8 24.4 C40 26.2 38.2 28.2 37.2 30.2 Z"
        fill={`url(#${finId})`}
      />
      <path
        d="M39.5 35.8 C41.2 38.8 41.2 41.5 39.5 42.6 C38 40.5 37.8 38.2 38.2 36.5 Z"
        fill="#EF4444"
      />

      <path
        d="M29.8 40.2 C31.8 31.8 39.8 24.8 50.8 24.8 C49.2 31.5 43 38.8 32.5 41.8 C31.2 42.2 30 41.4 29.8 40.2 Z"
        fill={`url(#${bodyId})`}
      />
      <path
        d="M34 36.5 C38 31.2 43.2 27.8 48.2 26.8"
        fill="none"
        stroke="#FEF08A"
        strokeOpacity="0.72"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M43.2 28.2 C42.8 31.2 43.8 33.4 45.8 34.4"
        fill="none"
        stroke="#991B1B"
        strokeOpacity="0.55"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      <circle cx="46.4" cy="28.3" r="1.45" fill="#0F172A" />
      <circle cx="46.8" cy="27.8" r="0.5" fill="#FFFFFF" />
    </svg>
  );
}
