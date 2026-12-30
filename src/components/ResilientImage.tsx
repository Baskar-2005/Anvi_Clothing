import { useState } from 'react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ResilientImage({ src, alt, className = '', loading = 'lazy' }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#EEE7DE] text-[#8A8179] select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="text-center px-4">
          <div className="font-display text-2xl tracking-[0.18em] text-[#29211E]/60">ANVI</div>
          <div className="mt-1 text-[11px] tracking-wider text-[#8A8179] line-clamp-1">{alt}</div>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
