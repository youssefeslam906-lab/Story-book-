import { useEffect, useRef, useState } from 'react';
import { Check, Film, ImageIcon, Upload, X } from 'lucide-react';
import { MediaType, MemoryPageData, PAGE_LIMITS } from '../types/memory';
import { getVideoEmbedUrl, uploadMediaFile } from '../lib/mediaUtils';
import { MediaRenderer } from './MediaRenderer';

interface MemoryModalProps {
  isOpen: boolean;
  editingPage: MemoryPageData | null;
  isCloudSynced: boolean;
  onClose: () => void;
  onSave: (data: {
    title: string;
    caption: string;
    memoryDate: string;
    location: string;
    mediaType: MediaType;
    mediaUrl: string;
    isFavorite: boolean;
  }) => Promise<void>;
}

export function MemoryModal({
  isOpen,
  editingPage,
  isCloudSynced,
  onClose,
  onSave,
}: MemoryModalProps) {
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [memoryDate, setMemoryDate] = useState('');
  const [location, setLocation] = useState('');
  const [caption, setCaption] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadDone, setUploadDone] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const abortControllerRef = useRef<AbortController | null>(null);
  const errorBoxRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      return;
    }

    if (editingPage) {
      setMediaType(editingPage.mediaType);
      setMediaUrl(editingPage.mediaUrl);
      setTitle(editingPage.title);
      setMemoryDate(editingPage.memoryDate);
      setLocation(editingPage.location);
      setCaption(editingPage.caption);
      setIsFavorite(editingPage.isFavorite);
    } else {
      setMediaType('image');
      setMediaUrl('');
      setTitle('');
      setMemoryDate('');
      setLocation('');
      setCaption('');
      setIsFavorite(false);
    }
    setLocalPreviewUrl(null);
    setIsUploading(false);
    setUploadProgress(0);
    setUploadDone(false);
    setErrorMsg('');
  }, [isOpen, editingPage]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    if (errorMsg && errorBoxRef.current) {
      errorBoxRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [errorMsg]);

  if (!isOpen) return null;

  const handleCancelUpload = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsUploading(false);
    setUploadProgress(0);
    setLocalPreviewUrl(null);
  };

  const processFile = async (file: File) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMsg('');
    setUploadDone(false);
    setUploadProgress(0);

    const preview = URL.createObjectURL(file);
    setLocalPreviewUrl(preview);

    const looksVideo =
      file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|3gp|ogg)$/i.test(file.name);
    setMediaType(looksVideo ? 'video' : 'image');

    setIsUploading(true);
    try {
      const result = await uploadMediaFile(file, {
        signal: controller.signal,
        onProgress: (pct) => setUploadProgress(pct),
        allowLocalDataUrlFallback: !isCloudSynced,
      });
      setMediaUrl(result.url);
      setMediaType(result.mediaType);
      setLocalPreviewUrl(null);
      setUploadDone(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setLocalPreviewUrl(null);
      setErrorMsg(err instanceof Error ? err.message : 'فشل رفع الملف.');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsUploading(false);
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    await processFile(file);
    input.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleUrlChange = (val: string) => {
    setLocalPreviewUrl(null);
    setUploadDone(false);
    setMediaUrl(val);
    const trimmed = val.trim();
    if (getVideoEmbedUrl(trimmed) || /\.(mp4|mov|webm|m4v|3gp|ogg)(\?|$)/i.test(trimmed)) {
      setMediaType('video');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isUploading) {
      setErrorMsg('يرجى الانتظار لحظة حتى يكتمل رفع الملف.');
      return;
    }

    if (!mediaUrl.trim()) {
      setErrorMsg('يرجى اختيار صورة أو فيديو أو وضع رابط صالح أولاً.');
      return;
    }

    const safeTitle =
      title.trim().slice(0, PAGE_LIMITS.titleMax) ||
      memoryDate.trim().slice(0, PAGE_LIMITS.titleMax) ||
      'ذكرى جميلة';

    setIsSaving(true);
    try {
      await onSave({
        title: safeTitle,
        caption: caption.trim().slice(0, PAGE_LIMITS.captionMax),
        memoryDate: memoryDate.trim().slice(0, PAGE_LIMITS.memoryDateMax),
        location: location.trim().slice(0, PAGE_LIMITS.locationMax),
        mediaType,
        mediaUrl: mediaUrl.trim().slice(0, PAGE_LIMITS.mediaUrlMax),
        isFavorite,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'تعذر حفظ الصفحة، تأكد من اتصالك أو حاول مرة أخرى.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const previewUrl = localPreviewUrl || mediaUrl.trim() || '';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1512]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FBF8F3] border border-[#E2D8C7] rounded-2xl shadow-xl my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2D8C7] flex items-center justify-between">
          <h2 className="font-book-serif text-2xl font-bold text-[#261F1A]">
            {editingPage ? 'تعديل صفحة الذكرى' : 'إضافة صفحة جديدة للكشكول'}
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

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#261F1A]">نوع المحتوى</span>
            <div className="flex items-center gap-1 p-1 bg-[#EFE8DC] rounded-lg self-start">
              <button
                type="button"
                onClick={() => setMediaType('image')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mediaType === 'image'
                    ? 'bg-[#FBF8F3] text-[#261F1A] shadow-sm'
                    : 'text-[#6D6258] hover:text-[#261F1A]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>صورة</span>
              </button>
              <button
                type="button"
                onClick={() => setMediaType('video')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mediaType === 'video'
                    ? 'bg-[#FBF8F3] text-[#261F1A] shadow-sm'
                    : 'text-[#6D6258] hover:text-[#261F1A]'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>فيديو</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`block border-2 border-dashed rounded-xl p-5 text-center transition-colors ${
                isUploading ? 'cursor-wait opacity-80' : 'cursor-pointer'
              } ${
                isDragging
                  ? 'border-[#881337] bg-[#881337]/5'
                  : 'border-[#D4C8B6] bg-[#F7F2E9] hover:border-[#881337]/60'
              }`}
            >
              <input
                type="file"
                accept="image/*,video/*"
                disabled={isUploading}
                onChange={handleFileChange}
                className="sr-only"
              />
              <Upload className="w-6 h-6 text-[#881337] mx-auto mb-2" strokeWidth={1.6} />
              <p className="text-sm font-medium text-[#261F1A]">
                {isUploading
                  ? `جاري رفع الملف... ${uploadProgress}%`
                  : uploadDone
                    ? 'تم رفع الملف بنجاح — اضغط لاختيار ملف آخر'
                    : 'اضغط هنا لاختيار صورة أو فيديو من جهازك'}
              </p>
              <p className="text-xs text-[#6D6258] mt-1">أو اسحب الملف وأفلته هنا</p>
            </label>

            {isUploading && (
              <div className="space-y-2">
                <div className="w-full h-2 rounded-full bg-[#EFE8DC] overflow-hidden">
                  <div
                    className="h-full bg-[#881337] transition-all duration-150"
                    style={{ width: `${Math.max(8, uploadProgress)}%` }}
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCancelUpload}
                    className="text-xs text-[#881337] hover:underline cursor-pointer"
                  >
                    إلغاء الرفع
                  </button>
                </div>
              </div>
            )}

            {uploadDone && !isUploading && (
              <p className="text-xs text-[#14532D] inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>تم تجهيز الملف بنجاح، يمكنك الحفظ الآن أو إضافة كلام بالأسفل.</span>
              </p>
            )}

            <input
              type="text"
              dir="ltr"
              value={mediaUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
              maxLength={PAGE_LIMITS.mediaUrlMax}
              placeholder={
                mediaType === 'video'
                  ? 'أو الصق رابط فيديو MP4 أو YouTube أو Vimeo أو Drive'
                  : 'أو الصق رابط الصورة المباشر'
              }
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] placeholder:text-[#9A8E82] focus:outline-none focus:border-[#881337]"
            />

            {previewUrl && (
              <div className="max-w-sm mx-auto pt-1">
                <MediaRenderer
                  mediaType={mediaType}
                  mediaUrl={previewUrl}
                  title={title || 'معاينة'}
                  aspectClass="aspect-[16/10]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
                عنوان الذكرى (اختياري)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={PAGE_LIMITS.titleMax}
                placeholder="مثال: أول رحلة لنا معاً"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] placeholder:text-[#9A8E82] focus:outline-none focus:border-[#881337]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
                التاريخ
              </label>
              <input
                type="text"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                maxLength={PAGE_LIMITS.memoryDateMax}
                placeholder="مثال: ١٤ فبراير ٢٠٢٥"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] placeholder:text-[#9A8E82] focus:outline-none focus:border-[#881337]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#261F1A] mb-1.5">
                المكان (اختياري)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={PAGE_LIMITS.locationMax}
                placeholder="مثال: كورنيش النيل"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] placeholder:text-[#9A8E82] focus:outline-none focus:border-[#881337]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-[#261F1A]">
                الكلام المكتوب تحت الصورة أو الفيديو
              </label>
              <span className="text-xs text-[#8C7E70] font-book-mono">
                {caption.length} / {PAGE_LIMITS.captionMax}
              </span>
            </div>
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={PAGE_LIMITS.captionMax}
              placeholder="اكتب مشاعرك، حكاية اليوم ده، أو رسالة حب تبقى للذكرى..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED3C1] rounded-lg text-[#261F1A] placeholder:text-[#9A8E82] leading-relaxed focus:outline-none focus:border-[#881337]"
            />
          </div>

          {errorMsg && (
            <p
              ref={errorBoxRef}
              className="text-sm text-[#991B1B] bg-red-50 border border-red-200 rounded-lg px-4 py-2.5"
            >
              {errorMsg}
            </p>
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
              disabled={isSaving || isUploading}
              className="px-6 py-2.5 text-sm font-medium rounded-lg bg-[#881337] text-white hover:bg-[#6B0F2B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isUploading
                ? `جاري الرفع ${uploadProgress}%...`
                : isSaving
                  ? 'جاري الحفظ...'
                  : editingPage
                    ? 'حفظ التعديلات'
                    : 'حفظ في الصفحة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
