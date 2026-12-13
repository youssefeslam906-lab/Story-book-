import { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool } from 'lucide-react';
import { BookData, CLOSING_LIMITS } from '../types/memory';
import { uploadMediaFile } from '../lib/mediaUtils';

interface ClosingLetterPageProps {
  book: BookData;
  pageNumber: number;
  side: 'right' | 'left';
  isMobileSinglePage: boolean;
  canEdit: boolean;
  isCloudSynced: boolean;
  onSaveClosing: (updates: {
    closingTitle: string;
    closingMessage: string;
    signatureUrl: string;
  }) => Promise<void>;
}

const INK_COLORS = [
  { id: 'navy', label: 'حبر أزرق', color: '#1E3A8A' },
  { id: 'ink', label: 'حبر أسود', color: '#1C1917' },
  { id: 'burgundy', label: 'حبر عنابي', color: '#881337' },
];

export function ClosingLetterPage({
  book,
  pageNumber,
  side,
  isMobileSinglePage,
  canEdit,
  isCloudSynced,
  onSaveClosing,
}: ClosingLetterPageProps) {
  const [isEditing, setIsEditing] = useState(
    () => canEdit && !book.signatureUrl && !book.closingMessage
  );
  const [title, setTitle] = useState(book.closingTitle || 'رسالة من القلب');
  const [message, setMessage] = useState(book.closingMessage || '');
  const [inkColor, setInkColor] = useState(INK_COLORS[0].color);
  const [hasDrawnStroke, setHasDrawnStroke] = useState(false);
  const [clearSignatureFlag, setClearSignatureFlag] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
  }>({ active: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    setTitle(book.closingTitle || 'رسالة من القلب');
    setMessage(book.closingMessage || '');
  }, [book.closingTitle, book.closingMessage]);

  useEffect(() => {
    if (!isEditing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(260, Math.round(rect.width));
    const height = Math.max(120, Math.round(rect.height));

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = inkColor;

    // If there is a saved signature and user hasn't cleared it, draw it onto canvas for reference
    if (book.signatureUrl && !clearSignatureFlag) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 0, 0, width, height);
      };
      img.src = book.signatureUrl;
    }
  }, [isEditing, book.signatureUrl, clearSignatureFlag]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleDrawStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    drawingRef.current = { active: true, lastX: pt.x, lastY: pt.y };

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = inkColor;
      ctx.fillStyle = inkColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    setHasDrawnStroke(true);
    setClearSignatureFlag(false);
  };

  const handleDrawMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    if (!drawingRef.current.active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);
    const midX = (drawingRef.current.lastX + pt.x) / 2;
    const midY = (drawingRef.current.lastY + pt.y) / 2;

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(drawingRef.current.lastX, drawingRef.current.lastY);
    ctx.quadraticCurveTo(drawingRef.current.lastX, drawingRef.current.lastY, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    drawingRef.current.lastX = pt.x;
    drawingRef.current.lastY = pt.y;
  };

  const handleDrawEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    drawingRef.current.active = false;
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawnStroke(false);
    setClearSignatureFlag(true);
  };

  const exportCanvasUrl = async (): Promise<string> => {
    if (clearSignatureFlag && !hasDrawnStroke) {
      return '';
    }
    if (!hasDrawnStroke && book.signatureUrl) {
      return book.signatureUrl;
    }
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawnStroke) {
      return book.signatureUrl || '';
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return book.signatureUrl || '';

    const sigFile = new File([blob], `signature_${Date.now()}.png`, { type: 'image/png' });
    try {
      const uploaded = await uploadMediaFile(sigFile, {
        allowLocalDataUrlFallback: !isCloudSynced,
      });
      return uploaded.url;
    } catch {
      // Compact dataURL fallback for local mode
      if (!isCloudSynced) {
        return canvas.toDataURL('image/png');
      }
      throw new Error('تعذر حفظ صورة التوقيع، حاول مرة أخرى.');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveFeedback('');
    try {
      const signatureUrl = await exportCanvasUrl();
      await onSaveClosing({
        closingTitle: title.trim().slice(0, CLOSING_LIMITS.titleMax) || 'رسالة من القلب',
        closingMessage: message.trim().slice(0, CLOSING_LIMITS.messageMax),
        signatureUrl,
      });
      setHasDrawnStroke(false);
      setClearSignatureFlag(false);
      setIsEditing(false);
      setSaveFeedback('تم حفظ الرسالة والإمضاء');
      setTimeout(() => setSaveFeedback(''), 2500);
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'تعذر الحفظ');
    } finally {
      setIsSaving(false);
    }
  };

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
      {/* Classic Kashkool Right Vertical Margin Lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 right-6 sm:right-10 w-[3px] border-r border-l border-[#9F1239]/25 z-0"
      />

      <div className="relative z-10 flex-1 flex flex-col">
        {/* Top Unruled Notebook Band */}
        <div className="notebook-header-band h-[56px] px-5 sm:px-8 pr-10 sm:pr-14 border-b border-[#9F1239]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#6D6258] font-book-mono">
            <span>صفحة {String(pageNumber).padStart(2, '0')}</span>
            <span aria-hidden="true">·</span>
            <span>الرسالة الختامية</span>
          </div>

          {canEdit && !isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEBC] bg-[#FAF6EE] text-[#881337] hover:bg-[#EFE8DC] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>تعديل الرسالة والإمضاء</span>
            </button>
          )}
        </div>

        {/* Ruled Letter & Signature Content */}
        <div className="p-5 sm:p-8 pr-10 sm:pr-14 pt-6 flex-1 flex flex-col justify-between">
          <div>
            {isEditing && canEdit ? (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={CLOSING_LIMITS.titleMax}
                  placeholder="عنوان الرسالة..."
                  className="w-full bg-transparent font-book-serif text-2xl sm:text-[26px] font-bold text-[#261F1A] leading-[32px] border-b border-dashed border-[#CBBFA9] focus:outline-none focus:border-[#881337]"
                />
                <textarea
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={CLOSING_LIMITS.messageMax}
                  placeholder="اكتب رسالتك الأخيرة هنا على سطور الكشكول..."
                  className="w-full bg-transparent text-[15px] sm:text-base text-[#2D251F] leading-[32px] resize-none focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <h2 className="font-book-serif text-2xl sm:text-[26px] font-bold text-[#261F1A] leading-[32px]">
                  {title || 'رسالة من القلب'}
                </h2>
                <p className="mt-2 text-[15px] sm:text-base text-[#2D251F] leading-[32px] whitespace-pre-line">
                  {message}
                </p>
              </div>
            )}
          </div>

          {/* Signature Section at Bottom of Page */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="mt-6 pt-4 border-t border-[#9F1239]/20"
          >
            {isEditing && canEdit ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6D6258]">
                    ارسم إمضاءك بيدك هنا:
                  </span>
                  <div className="flex items-center gap-2">
                    {INK_COLORS.map((ink) => (
                      <button
                        key={ink.id}
                        type="button"
                        onClick={() => setInkColor(ink.color)}
                        aria-label={ink.label}
                        className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                          inkColor === ink.color ? 'scale-125 ring-2 ring-[#881337]/40' : ''
                        }`}
                        style={{ backgroundColor: ink.color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="relative rounded-lg border border-dashed border-[#C7B9A4] bg-[#FFFDFA]/80 overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    onPointerDown={handleDrawStart}
                    onPointerMove={handleDrawMove}
                    onPointerUp={handleDrawEnd}
                    onPointerCancel={handleDrawEnd}
                    style={{ touchAction: 'none' }}
                    className="w-full h-[130px] cursor-crosshair block"
                  />
                  {!hasDrawnStroke && (!book.signatureUrl || clearSignatureFlag) && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#9A8E82]">
                      وقّع بإصبعك أو بالماوس هنا
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleClearCanvas}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEBC] bg-[#FAF6EE] text-[#6D6258] hover:text-[#261F1A] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>مسح الإمضاء</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {(book.closingMessage || book.signatureUrl) && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          setHasDrawnStroke(false);
                          setClearSignatureFlag(false);
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEBC] text-[#6D6258] hover:text-[#261F1A] cursor-pointer"
                      >
                        إلغاء
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleSave}
                      className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#881337] text-white hover:bg-[#6B0F2B] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'جاري الحفظ...' : 'حفظ الرسالة والإمضاء'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-end">
                <div className="w-full max-w-[240px] text-center">
                  {book.signatureUrl ? (
                    <img
                      src={book.signatureUrl}
                      alt="التوقيع"
                      className="h-20 w-auto mx-auto object-contain"
                    />
                  ) : (
                    <div className="h-12" aria-hidden="true" />
                  )}
                  <div className="mt-1 pt-1.5 border-t border-[#8C7E70]/40 text-xs text-[#6D6258] font-book-serif">
                    التوقيع · {book.coupleNames}
                  </div>
                </div>
              </div>
            )}

            {saveFeedback && (
              <p className="mt-2 text-xs text-[#14532D]">{saveFeedback}</p>
            )}
          </div>
        </div>
      </div>

      {/* Page Number Footer */}
      <div className="relative z-10 px-5 sm:px-8 pr-10 sm:pr-14 pb-5 pt-2 flex items-center justify-between text-xs text-[#8C7E70]">
        <span>{book.coupleNames}</span>
        <span className="font-book-mono">{pageNumber}</span>
      </div>
    </article>
  );
}
