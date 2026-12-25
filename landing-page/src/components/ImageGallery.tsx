import React, { useState, useEffect, useCallback, useMemo } from "react";
import { X, ChevronLeft, ChevronRight, Expand } from "lucide-react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200&auto=format&fit=crop";

interface ImageGalleryProps {
  images: string[];
  alt: string;
  aspectClassName?: string;
  className?: string;
  compact?: boolean;
  badges?: React.ReactNode;
}

export default function ImageGallery({
  images,
  alt,
  aspectClassName = "aspect-[16/9]",
  className = "",
  compact = false,
  badges,
}: ImageGalleryProps) {
  const validImages = useMemo(() => {
    const unique = Array.from(
      new Set((images || []).map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean))
    );
    return unique.length > 0 ? unique : ["/placeholder.svg"];
  }, [images]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [validImages.length, alt]);

  const hasMultiple = validImages.length > 1;
  const safeIndex = Math.min(activeIndex, validImages.length - 1);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
  }, [validImages.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % validImages.length);
  }, [validImages.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (hasMultiple && e.key === "ArrowLeft") goPrev();
      if (hasMultiple && e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, hasMultiple, goPrev, goNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || !hasMultiple) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    setTouchStartX(null);
  };

  return (
    <div className={className}>
      {/* Main large photo */}
      <div
        className={`relative overflow-hidden bg-muted group cursor-zoom-in ${aspectClassName}`}
        onClick={() => setLightboxOpen(true)}
      >
        <img
          src={validImages[safeIndex]}
          alt={`${alt} - photo ${safeIndex + 1}`}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
        />

        {badges}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(true);
          }}
          aria-label="View full screen"
          className="absolute bottom-3 right-3 p-2 rounded-full bg-black/55 text-white opacity-85 hover:opacity-100 transition-opacity backdrop-blur-sm"
        >
          <Expand className="w-3.5 h-3.5" />
        </button>

        {hasMultiple && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-semibold backdrop-blur-sm">
            {safeIndex + 1} / {validImages.length}
          </span>
        )}
      </div>

      {/* Thumbnails (hidden when there is only 1 photo) */}
      {hasMultiple && (
        <div className={`flex gap-2 overflow-x-auto ${compact ? "px-3 pt-2.5 pb-1" : "mt-3 pb-1"}`}>
          {validImages.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show photo ${idx + 1}`}
              className={`relative shrink-0 overflow-hidden rounded-lg border transition-all ${
                compact ? "w-12 h-10" : "w-20 h-14 sm:w-24 sm:h-16"
              } ${
                idx === safeIndex
                  ? "border-primary ring-2 ring-primary/40 opacity-100"
                  : "border-border opacity-65 hover:opacity-100"
              }`}
            >
              <img
                src={src}
                alt={`${alt} thumbnail ${idx + 1}`}
                loading="lazy"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                }}
              />
            </button>
          ))}
        </div>
      )}

      {/* Full-screen lightbox with swipe and close */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} gallery`}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close full-screen gallery"
            className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Previous photo"
                className="absolute left-3 sm:left-6 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="Next photo"
                className="absolute right-3 sm:right-6 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl max-h-[85vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={validImages[safeIndex]}
              alt={`${alt} - photo ${safeIndex + 1}`}
              className="max-w-full max-h-[85vh] object-contain rounded-lg select-none"
              onError={(e) => {
                (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
              }}
            />
          </div>

          {hasMultiple && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-white/10 text-white text-xs font-semibold tracking-wider">
              {safeIndex + 1} / {validImages.length}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
