import { useRef, useState } from 'react';
import { Camera, ImagePlus } from 'lucide-react';
import { motion } from 'motion/react';
import { BookData, COVER_THEMES } from '../types/memory';
import { uploadMediaFile } from '../lib/mediaUtils';

interface BookCoverProps {
  book: BookData;
  pageCount: number;
  canEdit: boolean;
  isCloudSynced: boolean;
  onOpenBook: () => void;
  onUpdateCoverImage: (url: string) => Promise<void>;
}

const SPIRAL_RING_COUNT = 14;

export function BookCover({
  book,
  pageCount,
  canEdit,
  isCloudSynced,
  onOpenBook,
  onUpdateCoverImage,
}: BookCoverProps) {
  const theme = COVER_THEMES[book.coverTheme] || COVER_THEMES.burgundy;
  const touchStartX = useRef<number | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 30) {
      onOpenBook();
    }
  };

  const handleCoverPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const result = await uploadMediaFile(file, {
        allowLocalDataUrlFallback: !isCloudSynced,
      });
      if (result.mediaType === 'image') {
        await onUpdateCoverImage(result.url);
      }
    } finally {
      input.value = '';
      setIsUploadingCover(false);
    }
  };

  return (
    <div className="w-full flex items-center justify-center px-5 py-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ y: -3 }}
        className="relative w-full max-w-[430px]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Layered ruled paper edges visible on the left side (RTL kashkool) */}
        <div
          aria-hidden="true"
          className="absolute inset-y-2.5 -left-3 w-4 rounded-l-lg bg-[#EFE8DC] border border-[#D8CEBC] shadow-sm"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-1.5 -left-1.5 w-3 rounded-l-lg bg-[#FAF6EE] border border-[#DFD5C5]"
        />

        {/* Spiral-Bound Hardcover Front Cover — opens on tap/click */}
        <div
          onClick={onOpenBook}
          role="button"
          tabIndex={0}
          aria-label={`افتح ${book.title}`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenBook();
            }
          }}
          className={`relative aspect-[3/4] w-full rounded-l-2xl rounded-r-md ${theme.bgClass} book-cover-texture shadow-[0_28px_60px_-14px_rgba(38,31,26,0.42)] cursor-pointer flex select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#881337]`}
        >
          {/* Metallic Twin-Wire Spiral Rings along the Right Spine Edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 inset-y-4 w-10 z-20 flex flex-col justify-between py-2"
          >
            {Array.from({ length: SPIRAL_RING_COUNT }).map((_, idx) => (
              <div key={`cover-ring-${idx}`} className="relative flex items-center h-4">
                {/* Punched hole on the cover */}
                <span className="absolute left-1.5 w-3 h-3 rounded-full bg-[#261F1A]/75 border border-white/20 shadow-inner" />
                {/* Twin-loop metallic wire coil */}
                <span className="relative z-10 w-8 h-2.5 rounded-full bg-gradient-to-b from-[#F5F5F4] via-[#A8A29E] to-[#44403C] border border-[#57534E]/60 shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
              </div>
            ))}
          </div>

          {/* Right Spiral Margin */}
          <div className="w-8 sm:w-10 h-full shrink-0 border-l border-black/20 bg-black/10 rounded-r-md" />

          {/* Cover Face with Intro Photo, Title, and Couple Names */}
          <div className="flex-1 p-4 sm:p-6 flex flex-col">
            <div
              className={`flex-1 border ${theme.foilBorder} rounded-lg p-4 sm:p-5 flex flex-col justify-between text-center`}
            >
              {/* Top Date / Header */}
              <div className="flex flex-col items-center gap-1.5">
                <span className={`text-[11px] tracking-widest ${theme.accentText} opacity-90`}>
                  {book.startDate || 'كشكول الذكريات'}
                </span>
                <div className="w-10 h-[1px] bg-[#EBD6A7]/35" />
              </div>

              {/* Framed Intro / Cover Photo ("صورة المقدمة") */}
              {(book.coverImageUrl || canEdit) && (
                <div className="my-3 relative mx-auto w-full max-w-[260px]">
                  <div className="p-1.5 bg-[#FAF6EE] rounded-md shadow-md border border-[#EBD6A7]/40 relative overflow-hidden">
                    {book.coverImageUrl ? (
                      <div className="aspect-[4/3] w-full rounded-xs overflow-hidden bg-[#EFE8DC]">
                        <img
                          src={book.coverImageUrl}
                          alt={book.title}
                          referrerPolicy={book.coverImageUrl.startsWith('http') ? 'no-referrer' : undefined}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] w-full rounded-xs bg-[#EFE8DC] flex flex-col items-center justify-center text-[#6D6258] p-3">
                        <ImagePlus className="w-6 h-6 text-[#881337]/70 mb-1" />
                        <span className="text-xs">أضف صورة المقدمة</span>
                      </div>
                    )}

                  {canEdit && (
                    <label
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      title="تغيير صورة المقدمة"
                      aria-label="تغيير صورة المقدمة"
                      className="absolute bottom-3 left-3 w-8 h-8 rounded-md bg-[#261F1A]/80 hover:bg-[#881337] text-white flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingCover}
                        onChange={handleCoverPhotoChange}
                        className="sr-only"
                      />
                      <Camera className="w-4 h-4" />
                    </label>
                  )}

                  {isUploadingCover && (
                    <div className="absolute inset-0 bg-[#261F1A]/60 flex items-center justify-center text-xs text-white">
                      جاري رفع الصورة...
                    </div>
                  )}
                </div>
              </div>
              )}

              {/* Title & Couple Names */}
              <div className="space-y-1.5">
                <h1 className="font-book-serif text-2xl sm:text-3xl font-bold text-[#FAF5EC] leading-snug text-balance">
                  {book.title}
                </h1>
                <p className={`font-book-serif text-lg sm:text-xl ${theme.accentText}`}>
                  {book.coupleNames}
                </p>
                {book.subtitle && (
                  <p className="text-[11px] sm:text-xs text-[#FAF5EC]/80 leading-relaxed line-clamp-2 max-w-[26ch] mx-auto">
                    {book.subtitle}
                  </p>
                )}
              </div>

              {/* Bottom Open Prompt */}
              <div className="w-full pt-3 mt-2 border-t border-[#EBD6A7]/20 flex items-center justify-between text-[11px] text-[#FAF5EC]/80">
                <span className="font-book-mono">{pageCount} صفحات</span>
                <span>اضغط لفتح الكشكول</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
