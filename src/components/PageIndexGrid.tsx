import { useState } from 'react';
import { Film, Heart, ImageIcon, Plus } from 'lucide-react';
import { MemoryPageData } from '../types/memory';

interface PageIndexGridProps {
  pages: MemoryPageData[];
  canEdit: boolean;
  onSelectPage: (pageIndex: number) => void;
  onAddPage: () => void;
}

type IndexFilter = 'all' | 'favorites' | 'image' | 'video';

export function PageIndexGrid({
  pages,
  canEdit,
  onSelectPage,
  onAddPage,
}: PageIndexGridProps) {
  const [filter, setFilter] = useState<IndexFilter>('all');

  const filteredPages = pages
    .map((page, index) => ({ page, originalIndex: index }))
    .filter(({ page }) => {
      if (filter === 'favorites') return page.isFavorite;
      if (filter === 'image') return page.mediaType === 'image';
      if (filter === 'video') return page.mediaType === 'video';
      return true;
    });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2D8C7]">
        <div>
          <h2 className="font-book-serif text-3xl font-bold text-[#261F1A]">
            فهرس الذكريات
          </h2>
          <p className="text-sm text-[#6D6258] mt-1">
            اختر أي صفحة للفتح مباشرة في وضع الكتاب.
          </p>
        </div>

        {/* Interactive segmented filter bar */}
        <div className="flex items-center gap-1 p-1 bg-[#EFE8DC] rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'favorites', label: 'المفضلة' },
              { id: 'image', label: 'صور' },
              { id: 'video', label: 'فيديو' },
            ] as { id: IndexFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#FBF8F3] text-[#261F1A] shadow-sm'
                  : 'text-[#6D6258] hover:text-[#261F1A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredPages.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-book-serif text-xl text-[#261F1A]">
            لا توجد صفحات مطابقة لهذا التصنيف
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={onAddPage}
              className="mt-4 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#881337] text-white hover:bg-[#6B0F2B] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة ذكرى جديدة</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPages.map(({ page, originalIndex }) => (
            <button
              key={page.id}
              type="button"
              onClick={() => onSelectPage(originalIndex)}
              className="group text-right bg-[#F7F2E9] border border-[#E2D8C7] rounded-xl overflow-hidden hover:border-[#881337]/50 transition-colors flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full bg-[#EFE8DC] overflow-hidden">
                {page.mediaType === 'video' ? (
                  <div className="w-full h-full bg-[#241E1A] flex flex-col items-center justify-center text-[#FAF5EC] p-4">
                    <Film className="w-8 h-8 text-[#EBD6A7] mb-2" strokeWidth={1.5} />
                    <span className="text-xs text-[#FAF5EC]/80">فيديو ذكرى</span>
                  </div>
                ) : (
                  <img
                    src={page.mediaUrl}
                    alt={page.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between w-full">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6D6258] font-book-mono">
                    <span className="inline-flex items-center gap-1.5">
                      <span>صفحة {String(originalIndex + 1).padStart(2, '0')}</span>
                      {page.memoryDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{page.memoryDate}</span>
                        </>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#881337]">
                      {page.mediaType === 'video' ? (
                        <Film className="w-3.5 h-3.5" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-[#6D6258]" />
                      )}
                      {page.isFavorite && <Heart className="w-3.5 h-3.5" fill="currentColor" />}
                    </span>
                  </div>

                  <h3 className="mt-2 font-book-serif text-xl font-bold text-[#261F1A] line-clamp-1">
                    {page.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#6D6258] line-clamp-2 leading-relaxed">
                    {page.caption}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
