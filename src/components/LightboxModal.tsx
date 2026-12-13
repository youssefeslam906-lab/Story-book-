import { useEffect } from 'react';
import { X } from 'lucide-react';
import { MemoryPageData } from '../types/memory';

interface LightboxModalProps {
  page: MemoryPageData | null;
  onClose: () => void;
}

export function LightboxModal({ page, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!page) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [page, onClose]);

  if (!page) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1512]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق"
        className="fixed top-5 right-5 w-11 h-11 rounded-lg bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      <div
        className="max-w-4xl w-full flex flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={page.mediaUrl}
          alt={page.title}
          referrerPolicy="no-referrer"
          className="max-h-[75vh] w-auto rounded-xl object-contain shadow-2xl border border-white/10"
        />
        <div className="text-center max-w-2xl px-4">
          <h3 className="font-book-serif text-2xl font-bold text-[#FAF5EC]">
            {page.title}
          </h3>
          <p className="mt-1.5 text-sm text-[#E5DDD0] leading-relaxed">
            {page.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
