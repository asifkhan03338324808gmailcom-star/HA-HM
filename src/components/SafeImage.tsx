import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { safeImageUrl } from '../utils/format';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = 'w-full h-full object-cover', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = safeImageUrl(src);

  if (!validSrc || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#EDE8DC] via-[#F7F5EF] to-[#E2ECE6] flex flex-col items-center justify-center p-4 text-center">
        <Sprout className="w-7 h-7 text-[#115E3F]/60 mb-1.5" strokeWidth={1.6} />
        {fallbackLabel ? (
          <span className="text-xs text-[#395246] line-clamp-2">{fallbackLabel}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
