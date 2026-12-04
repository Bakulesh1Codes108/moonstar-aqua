import React from 'react';
import { Camera } from 'lucide-react';

export default function ProductMedia({
  images = [],
  videos = [],
  alt = '',
  compact = false,
  className = 'h-full w-full object-cover',
}) {
  const firstImg = Array.isArray(images) && images[0];
  const firstVid = Array.isArray(videos) && videos[0];

  if (firstImg) {
    return <img src={firstImg} alt={alt} loading="lazy" className={className} />;
  }

  if (firstVid) {
    return (
      <video
        src={firstVid}
        autoPlay
        loop
        muted
        playsInline
        className={className}
      />
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#ECF4EF] to-[#DCEBE2] text-[#4B7562] ${
        compact ? 'p-1' : 'p-4'
      }`}
    >
      <Camera className={compact ? 'h-4 w-4 opacity-70' : 'h-8 w-8 opacity-75'} />
      {!compact && (
        <span className="mt-1.5 text-center text-[11px] font-bold tracking-wide text-[#3E6654]">
          Add Photo in Admin
        </span>
      )}
    </div>
  );
}
