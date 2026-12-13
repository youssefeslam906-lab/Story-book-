import { useEffect, useState } from 'react';
import { Check, Copy, Lock, Share2, Upload, X } from 'lucide-react';
import { BOOK_LIMITS, BookData, COVER_THEMES, CoverTheme } from '../types/memory';
import { uploadMediaFile } from '../lib/mediaUtils';

interface CoverSettingsModalProps {
  isOpen: boolean;
  book: BookData;
  isCloudSynced: boolean;
  onClose: () => void;
  onSave: (updates: {
    title: string;
    coupleNames: string;
    subtitle: string;
    startDate: string;
    coverTheme: CoverTheme;
    coverImageUrl: string;
    isPublic: boolean;
  }) => Promise<void>;
}

export function CoverSettingsModal({
  isOpen,
  book,
  isCloudSynced,
  onClose,
  onSave,
}: CoverSettingsModalProps) {
  const [title, setTitle] = useState(book.title);
  const [coupleNames, setCoupleNames] = useState(book.coupleNames);
  const [subtitle, setSubtitle] = useState(book.subtitle);
  const [startDate, setStartDate] = useState(book.startDate);
  const [coverTheme, setCoverTheme] = useState<CoverTheme>(book.coverTheme);
  const [coverImageUrl, setCoverImageUrl] = useState(book.coverImageUrl || '');
  const [isPublic, setIsPublic] = useState(book.isPublic);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(book.title);
    setCoupleNames(book.coupleNames);
    setSubtitle(book.subtitle);
    setStartDate(book.startDate);
    setCoverTheme(book.coverTheme);
    setCoverImageUrl(book.coverImageUrl || '');
    setIsPublic(book.isPublic);
    setCoverError('');
    setCopied(false);
  }, [isOpen, book]);

  if (!isOpen) return null;

  const shareUrl = `${window.location.origin}/?book=${book.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setCoverError('');
    setIsUploadingCover(true);
    try {
      const result = await uploadMediaFile(file, {
        allowLocalDataUrlFallback: !isCloudSynced,
      });
      if (result.mediaType === 'image') {
        setCoverImageUrl(result.url);
      } else {
        setCoverError('يرجى اختيار صورة للغلاف.');
      }
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'تعذر رفع صورة الغلاف.');
    } finally {
      input.value = '';
      setIsUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingCover) return;
    setIsSaving(true);
    try {
      await onSave({
        title: title.trim().slice(0, BOOK_LIMITS.titleMax) || 'كتاب ذكرياتنا',
        coupleNames: coupleNames.trim().slice(0, BOOK_LIMITS.coupleNamesMax) || 'نحن معاً',
        subtitle: subtitle.trim().slice(0, BOOK_LIMITS.subtitleMax),
        startDate: startDate.trim().slice(0, BOOK_LIMITS.startDateMax),
        coverTheme,
        coverImageUrl: coverImageUrl.trim().slice(0, BOOK_LIMITS.coverImageUrlMax),
        isPublic,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1512]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FBF8F3] border border-[#E2D8C7] rounded-2xl shadow-xl my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2D8C7] flex items-center justify-between">
          <h2 className="font-book-serif text-2xl font-bold text-[#261F1A]">
            تخصيص غلاف الكشكول والمشاركة
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg text-[#6D6258] hover:text-[#261F1A] hover:bg-[#EFE8DC] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Cover Intro Photo Upload */}
          <div className="space-y-2.5">
            <span className="block text-sm font-medium text-[#261F1A]">صورة المقدمة على الغلاف</span>
            <div className="flex items-center gap-3">
              {coverImageUrl && (
                <img
                  src={coverImageUrl}
                  alt="صورة المقدمة"
                  className="w-20 h-16 rounded-md object-cover border border-[#DED3C1] shrink-0"
                />
              )}
              <label className="flex-1 px-4 py-2.5 rounded-lg border border-[#D8CEBC] bg-[#F7F2E9] hover:bg-[#EFE8DC] text-xs font-medium text-[#261F1A] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingCover}
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
                <Upload className="w-4 h-4 text-[#881337]" />
                <span>{isUploadingCover ? 'جاري رفع الصورة...' : 'اختيار صورة من جهازك'}</span>
              </label>
              {coverImageUrl && (
                <button
                  type="button"
                  onClick={() => setCoverImageUrl('')}
                  className="px-3 py-2.5 text-xs rounded-lg border border-[#DED3C1] text-[#6D6258] hover:text-[#991B1B] cursor-pointer"
                >
                  مسح
                </button>
              )}
            </div>
            {coverError && <p className="text-xs text-[#991B1B]">{coverError}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
              عنوان الكشكول
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={BOOK_LIMITS.titleMax}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] focus:outline-none focus:border-[#881337]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
                الأسماء على الغلاف
              </label>
              <input
                type="text"
                required
                value={coupleNames}
                onChange={(e) => setCoupleNames(e.target.value)}
                maxLength={BOOK_LIMITS.coupleNamesMax}
                placeholder="مثال: أحمد & سارة"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] focus:outline-none focus:border-[#881337]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
                تاريخ البداية
              </label>
              <input
                type="text"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                maxLength={BOOK_LIMITS.startDateMax}
                placeholder="مثال: منذ ١٤ فبراير ٢٠٢٤"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] focus:outline-none focus:border-[#881337]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
              إهداء قصير على الغلاف
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={BOOK_LIMITS.subtitleMax}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] focus:outline-none focus:border-[#881337]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#261F1A] mb-2">لون الغلاف</span>
            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(COVER_THEMES) as CoverTheme[]).map((themeKey) => {
                const item = COVER_THEMES[themeKey];
                const selected = coverTheme === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() => setCoverTheme(themeKey)}
                    className={`px-3 py-2.5 rounded-lg border text-right flex items-center gap-2.5 transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#881337] bg-[#EFE8DC]'
                        : 'border-[#DED3C1] bg-white hover:bg-[#F7F2E9]'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full shrink-0 ${item.bgClass}`} />
                    <span className="text-xs font-medium text-[#261F1A]">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isCloudSynced && (
            <div className="p-4 rounded-xl bg-[#F7F2E9] border border-[#E2D8C7] space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {isPublic ? (
                    <Share2 className="w-4 h-4 text-[#881337]" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#6D6258]" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-[#261F1A]">
                      مشاركة الكتاب برابط مباشر
                    </p>
                    <p className="text-xs text-[#6D6258]">
                      عند التفعيل، يمكن لمن يملك الرابط تصفح الكتاب بدون تعديل.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPublic}
                  onClick={() => setIsPublic((v) => !v)}
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                    isPublic ? 'bg-[#881337]' : 'bg-[#CFC4B4]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                      isPublic ? 'left-1' : 'right-1'
                    }`}
                  />
                </button>
              </div>

              {isPublic && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={shareUrl}
                    className="flex-1 px-3 py-2 text-xs bg-white border border-[#DED3C1] rounded-lg text-[#6D6258] font-book-mono"
                  />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEBC] bg-white hover:bg-[#EFE8DC] text-[#261F1A] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#14532D]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E2D8C7]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D8CEBC] text-[#261F1A] hover:bg-[#EFE8DC] transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingCover}
              className="px-6 py-2.5 text-sm font-medium rounded-lg bg-[#881337] text-white hover:bg-[#6B0F2B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSaving ? 'جاري الحفظ...' : 'حفظ الغلاف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
