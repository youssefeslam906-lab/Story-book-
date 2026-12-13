import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BookData, COVER_THEMES, MemoryPageData } from '../types/memory';
import { MediaRenderer } from './MediaRenderer';
import { ClosingLetterPage } from './ClosingLetterPage';

interface BookSpreadProps {
  book: BookData;
  pages: MemoryPageData[];
  currentSpreadIndex: number;
  isMobileSinglePage: boolean;
  canEdit: boolean;
  isCloudSynced: boolean;
  onChangeSpread: (index: number) => void;
  onBackToCover: () => void;
  onToggleFavorite: (page: MemoryPageData) => void;
  onEditPage: (page: MemoryPageData) => void;
  onDeletePage: (page: MemoryPageData) => void;
  onAddPage: () => void;
  onZoomMedia: (page: MemoryPageData) => void;
  onSaveClosing: (updates: {
    closingTitle: string;
    closingMessage: string;
    signatureUrl: string;
  }) => Promise<void>;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest('button, a, video, iframe, input, textarea, select, canvas, label, [role="button"]')
  );
}

const CENTER_SPIRAL_RINGS = 13;

export function BookSpread({
  book,
  pages,
  currentSpreadIndex,
  isMobileSinglePage,
  canEdit,
  isCloudSynced,
  onChangeSpread,
  onBackToCover,
  onToggleFavorite,
  onEditPage,
  onDeletePage,
  onAddPage,
  onZoomMedia,
  onSaveClosing,
}: BookSpreadProps) {
  const step = isMobileSinglePage ? 1 : 2;
  const totalSlots = pages.length + 1;
  const totalSpreads = Math.max(1, Math.ceil(totalSlots / step));
  const safeSpread = Math.min(Math.max(0, currentSpreadIndex), totalSpreads - 1);

  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');
  const [dragOffset, setDragOffset] = useState(0);

  const gestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lockedAxis: 'x' | 'y' | null;
  }>({ active: false, startX: 0, startY: 0, lastX: 0, lockedAxis: null });

  const goNext = useCallback(() => {
    if (safeSpread < totalSpreads - 1) {
      setFlipDirection('next');
      onChangeSpread(safeSpread + 1);
    }
  }, [safeSpread, totalSpreads, onChangeSpread]);

  const goPrev = useCallback(() => {
    setFlipDirection('prev');
    if (safeSpread > 0) {
      onChangeSpread(safeSpread - 1);
    } else {
      onBackToCover();
    }
  }, [safeSpread, onChangeSpread, onBackToCover]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        goNext();
      } else if (e.key === 'ArrowRight') {
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isInteractiveTarget(e.target)) return;
    gestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lockedAxis: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active) return;

    g.lastX = e.clientX;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (!g.lockedAxis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      g.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }

    if (g.lockedAxis === 'x') {
      const clamped = Math.max(-90, Math.min(90, dx * 0.45));
      setDragOffset(clamped);
    }
  };

  const handlePointerEnd = () => {
    const g = gestureRef.current;
    if (!g.active) return;
    const dx = g.lastX - g.startX;
    const axis = g.lockedAxis;
    g.active = false;
    g.lockedAxis = null;
    setDragOffset(0);

    if (axis === 'x' && Math.abs(dx) > 40) {
      if (dx > 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const rightSlotIndex = safeSpread * step;
  const leftSlotIndex = isMobileSinglePage ? -1 : safeSpread * step + 1;
  const coverTheme = COVER_THEMES[book.coverTheme] || COVER_THEMES.burgundy;

  const renderMemoryPage = (page: MemoryPageData, pageNumber: number, side: 'right' | 'left') => {
    const metaParts = [`صفحة ${String(pageNumber).padStart(2, '0')}`];
    if (page.memoryDate) metaParts.push(page.memoryDate);
    if (page.location) metaParts.push(page.location);

    return (
      <article
        className={`notebook-page flex flex-col justify-between min-h-[540px] sm:min-h-[580px] ${
          !isMobileSinglePage
            ? side === 'right'
              ? 'book-gutter-left border-l border-[#D8CBB8]'
              : 'book-gutter-right'
            : ''
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 right-6 sm:right-10 w-[3px] border-r border-l border-[#9F1239]/25 z-0"
        />

        <div className="relative z-10 flex-1 flex flex-col">
          <div className="notebook-header-band h-[56px] px-5 sm:px-8 pr-10 sm:pr-14 border-b border-[#9F1239]/30 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6D6258] font-book-mono">
              {metaParts.map((part, idx) => (
                <span key={`${page.id}-meta-${idx}`} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{part}</span>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(page)}
                    aria-label={page.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      page.isFavorite
                        ? 'text-[#881337] bg-[#881337]/10'
                        : 'text-[#6D6258] hover:text-[#881337] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <Heart
                      className="w-4 h-4"
                      fill={page.isFavorite ? 'currentColor' : 'none'}
                      strokeWidth={1.75}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditPage(page)}
                    aria-label="تعديل الصفحة"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6D6258] hover:text-[#261F1A] hover:bg-[#EFE8DC] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePage(page)}
                    aria-label="حذف الصفحة"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6D6258] hover:text-[#991B1B] hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </>
              )}
              {!canEdit && page.isFavorite && (
                <span
                  aria-label="ذكرى مفضلة"
                  className="w-8 h-8 flex items-center justify-center text-[#881337]"
                >
                  <Heart className="w-4 h-4" fill="currentColor" strokeWidth={1.75} />
                </span>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-8 pr-10 sm:pr-14 pt-6 flex-1 flex flex-col">
            <MediaRenderer
              mediaType={page.mediaType}
              mediaUrl={page.mediaUrl}
              title={page.title}
              onZoom={page.mediaType === 'image' ? () => onZoomMedia(page) : undefined}
            />

            <div className="mt-5">
              <h2 className="font-book-serif text-2xl sm:text-[26px] font-bold text-[#261F1A] leading-[32px] text-balance">
                {page.title}
              </h2>
              {page.caption && (
                <p className="mt-2 text-[15px] sm:text-base text-[#362E27] leading-[32px] whitespace-pre-line">
                  {page.caption}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 px-5 sm:px-8 pr-10 sm:pr-14 pb-5 pt-2 flex items-center justify-between text-xs text-[#8C7E70]">
          <span>{book.coupleNames}</span>
          <span className="font-book-mono">{pageNumber}</span>
        </div>
      </article>
    );
  };

  const renderSlot = (slotIndex: number, side: 'right' | 'left') => {
    if (slotIndex >= 0 && slotIndex < pages.length) {
      return renderMemoryPage(pages[slotIndex], slotIndex + 1, side);
    }
    if (slotIndex === pages.length) {
      return (
        <ClosingLetterPage
          book={book}
          pageNumber={pages.length + 1}
          side={side}
          isMobileSinglePage={isMobileSinglePage}
          canEdit={canEdit}
          isCloudSynced={isCloudSynced}
          onSaveClosing={onSaveClosing}
        />
      );
    }
    return renderBlankEndCoverPage();
  };

  const renderBlankEndCoverPage = () => (
    <div className="notebook-page book-gutter-right relative flex flex-col items-center justify-center p-8 lg:p-10 min-h-[540px] sm:min-h-[580px] text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 right-6 sm:right-10 w-[3px] border-r border-l border-[#9F1239]/25 z-0"
      />
      <div className="notebook-header-band absolute top-0 inset-x-0 h-[56px] border-b border-[#9F1239]/30" />

      <div className="relative z-10 max-w-xs space-y-4 mt-6">
        <p className="font-book-serif text-2xl text-[#261F1A] leading-[32px]">
          «تم بحب... ولكل ذكرى هنا مكان في القلب»
        </p>
        <p className="text-xs text-[#6D6258] leading-relaxed">
          {book.coupleNames} · {pages.length} صفحات ذكريات
        </p>
        {canEdit && (
          <button
            type="button"
            onClick={onAddPage}
            className="mt-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[#881337]/30 bg-[#FAF6EE] text-[#881337] hover:bg-[#881337] hover:text-white transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة ذكرى جديدة</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 select-none">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{
          touchAction: 'pan-y',
          perspective: '1800px',
        }}
        className={`relative ${coverTheme.bgClass} p-2 sm:p-3.5 rounded-2xl shadow-[0_28px_65px_-16px_rgba(38,31,26,0.34)] border border-black/20 cursor-grab active:cursor-grabbing`}
      >
        {/* Mobile right-edge spiral wire rings when showing single page */}
        {isMobileSinglePage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2.5 inset-y-6 w-7 z-20 flex flex-col justify-between py-2"
          >
            {Array.from({ length: CENTER_SPIRAL_RINGS }).map((_, idx) => (
              <div key={`m-ring-${idx}`} className="relative flex items-center h-3.5">
                <span className="w-6 h-2 rounded-full bg-gradient-to-b from-[#F5F5F4] via-[#A8A29E] to-[#44403C] border border-[#57534E]/60 shadow-sm" />
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={goPrev}
          aria-label={safeSpread === 0 ? 'العودة للغلاف' : 'الصفحة السابقة'}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#261F1A]/15 hover:bg-[#261F1A]/35 text-white flex items-center justify-center transition-colors backdrop-blur-xs cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {safeSpread < totalSpreads - 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="الصفحة التالية"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#261F1A]/15 hover:bg-[#261F1A]/35 text-white flex items-center justify-center transition-colors backdrop-blur-xs cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          style={{
            transform:
              dragOffset !== 0
                ? `translateX(${dragOffset}px) rotateY(${dragOffset * 0.06}deg)`
                : undefined,
            transition: dragOffset === 0 ? 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
          }}
          className="relative rounded-xl overflow-hidden bg-[#FAF6EE] border border-[#DFD5C5]"
        >
          {/* Metallic Twin-Wire Spiral Rings down center spine on desktop 2-page spread */}
          {!isMobileSinglePage && (
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:flex flex-col justify-between items-center absolute inset-y-6 left-1/2 -translate-x-1/2 z-20 w-10"
            >
              {Array.from({ length: CENTER_SPIRAL_RINGS }).map((_, idx) => (
                <div key={`spiral-${idx}`} className="relative w-full flex items-center justify-center h-4">
                  <span className="absolute right-0.5 w-2.5 h-2.5 rounded-full bg-[#3A3028]/35 shadow-inner" />
                  <span className="absolute left-0.5 w-2.5 h-2.5 rounded-full bg-[#3A3028]/35 shadow-inner" />
                  <span className="relative z-10 w-8 h-2 rounded-full bg-gradient-to-b from-[#F5F5F4] via-[#A8A29E] to-[#57534E] border border-[#57534E]/50 shadow-[0_1px_3px_rgba(0,0,0,0.35)]" />
                </div>
              ))}
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${safeSpread}-${isMobileSinglePage ? 'm' : 'd'}`}
              initial={{
                opacity: 0,
                rotateY: flipDirection === 'next' ? 10 : -10,
                x: flipDirection === 'next' ? -18 : 18,
              }}
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={{
                opacity: 0,
                rotateY: flipDirection === 'next' ? -10 : 10,
                x: flipDirection === 'next' ? 18 : -18,
              }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className={
                isMobileSinglePage
                  ? 'grid grid-cols-1'
                  : 'grid grid-cols-1 lg:grid-cols-2 items-stretch'
              }
            >
              {renderSlot(rightSlotIndex, 'right')}
              {!isMobileSinglePage && renderSlot(leftSlotIndex, 'left')}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        {Array.from({ length: totalSpreads }).map((_, idx) => (
          <button
            key={`spread-dot-${idx}`}
            type="button"
            onClick={() => {
              setFlipDirection(idx >= safeSpread ? 'next' : 'prev');
              onChangeSpread(idx);
            }}
            aria-label={`صفحة ${idx + 1}`}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              idx === safeSpread
                ? 'w-6 bg-[#881337]'
                : 'w-2 bg-[#D4C8B6] hover:bg-[#A69783]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
