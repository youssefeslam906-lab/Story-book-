import { useEffect, useRef, useState } from 'react';
import { Film, ImageIcon } from 'lucide-react';
import { MediaType } from '../types/memory';
import { getVideoEmbedUrl } from '../lib/mediaUtils';

interface MediaRendererProps {
  mediaType: MediaType;
  mediaUrl: string;
  title: string;
  onZoom?: () => void;
  aspectClass?: string;
}

export function MediaRenderer({
  mediaType,
  mediaUrl,
  title,
  onZoom,
  aspectClass = 'aspect-[4/3]',
}: MediaRendererProps) {
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setHasError(false);
  }, [mediaUrl, mediaType]);

  useEffect(() => {
    if (mediaType !== 'video' || !videoRef.current) return;
    const videoEl = videoRef.current;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.play().catch(() => {
      // Ignore autoplay promise rejections if browser temporarily blocks playback
    });
  }, [mediaType, mediaUrl]);

  if (!mediaUrl || hasError) {
    return (
      <div
        className={`w-full ${aspectClass} rounded-md border border-[#DED3C1] bg-[#EFE8DC] flex flex-col items-center justify-center p-6 text-center`}
      >
        {mediaType === 'video' ? (
          <Film className="w-7 h-7 text-[#881337]/70 mb-2" strokeWidth={1.5} />
        ) : (
          <ImageIcon className="w-7 h-7 text-[#881337]/70 mb-2" strokeWidth={1.5} />
        )}
        <p className="font-book-serif text-base text-[#261F1A] line-clamp-1">{title}</p>
        <span className="text-xs text-[#6D6258] mt-1">
          {mediaType === 'video' ? 'تعذر تشغيل الفيديو' : 'تعذر تحميل الصورة'}
        </span>
      </div>
    );
  }

  if (mediaType === 'video') {
    const embedUrl = getVideoEmbedUrl(mediaUrl);
    if (embedUrl) {
      return (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="p-1.5 bg-white border border-[#DED3C1] rounded-md shadow-xs"
        >
          <div className={`w-full ${aspectClass} rounded-xs overflow-hidden bg-[#1F1A17]`}>
            <iframe
              key={embedUrl}
              src={embedUrl}
              title={title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      );
    }

    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="p-1.5 bg-white border border-[#DED3C1] rounded-md shadow-xs"
      >
        <div className={`w-full ${aspectClass} rounded-xs overflow-hidden bg-black relative`}>
          <video
            ref={videoRef}
            key={mediaUrl}
            src={mediaUrl}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="auto"
            onCanPlay={(e) => {
              const el = e.currentTarget;
              el.muted = true;
              if (el.paused) {
                el.play().catch(() => {});
              }
            }}
            onError={() => setHasError(true)}
            className="w-full h-full object-contain"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="p-1.5 bg-white border border-[#DED3C1] rounded-md shadow-xs">
      <div
        onClick={onZoom}
        className={`group relative w-full ${aspectClass} rounded-xs overflow-hidden bg-[#EFE8DC] ${
          onZoom ? 'cursor-zoom-in' : ''
        }`}
      >
        <img
          key={mediaUrl}
          src={mediaUrl}
          alt={title}
          referrerPolicy={mediaUrl.startsWith('http') ? 'no-referrer' : undefined}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />
      </div>
    </div>
  );
}
