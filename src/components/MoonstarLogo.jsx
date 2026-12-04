import React from 'react';

export default function MoonstarLogo({ size = 40, className = '' }) {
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
        <linearGradient id="ms-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#052E24" />
          <stop offset="55%" stopColor="#0B4F3E" />
          <stop offset="100%" stopColor="#0D6E6E" />
        </linearGradient>
        <linearGradient id="ms-moon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="60%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="ms-fish" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#A7F3D0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#ms-bg)" />
      <circle cx="32" cy="34" r="24" fill="#34D399" fillOpacity="0.14" />
      {/* Star */}
      <path
        d="M49 12 L50.4 15.6 L54 17 L50.4 18.4 L49 22 L47.6 18.4 L44 17 L47.6 15.6 Z"
        fill="#FDE68A"
      />
      <circle cx="15" cy="18" r="1.4" fill="#A7F3D0" fillOpacity="0.85" />
      {/* Crescent Moon */}
      <path
        d="M38 14 C25 14 15 24 15 36 C15 47 24 54 36 53 C27 50 23 42 24 33 C25 24 31 18 38 14 Z"
        fill="url(#ms-moon)"
      />
      {/* Flowing tail & fins emerging from the crescent moon */}
      <path d="M27 36 C21 41 18 46 21 49 C24 46 28 43 32 39 Z" fill="#2DD4BF" fillOpacity="0.9" />
      <path d="M30 34 C25 36 22 39 24 43 C27 42 30 39 33 36 Z" fill="#67E8F9" fillOpacity="0.75" />
      {/* Leaping tropical fish body */}
      <path
        d="M28 37 C31 28 39 22 48 22 C46 28 41 35 32 39 C30 39 28.5 38.2 28 37 Z"
        fill="url(#ms-fish)"
      />
      {/* Dorsal fin */}
      <path d="M33 28 C35 21 40 18 44 20 C41 22 38 25 36 27 Z" fill="#A7F3D0" fillOpacity="0.92" />
      {/* Eye */}
      <circle cx="43.5" cy="24.8" r="1.3" fill="#042F2E" />
      <circle cx="43.9" cy="24.4" r="0.45" fill="#FFFFFF" />
      {/* Ripples & water droplets */}
      <path
        d="M20 51 Q32 47 45 51"
        fill="none"
        stroke="#67E8F9"
        strokeOpacity="0.68"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="48" cy="29" r="1.1" fill="#BAE6FD" fillOpacity="0.85" />
      <circle cx="51" cy="25" r="0.8" fill="#BAE6FD" fillOpacity="0.65" />
    </svg>
  );
}
