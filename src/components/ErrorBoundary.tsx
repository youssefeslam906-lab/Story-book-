import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع أثناء تحميل كتاب الذكريات.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FBF8F3] px-6 py-12 text-[#261F1A]">
          <div className="max-w-md w-full bg-[#F7F2E9] border border-[#E2D8C7] rounded-xl p-8 text-center shadow-sm">
            <h1 className="font-book-serif text-2xl font-bold mb-3">
              عذراً، توقّف عرض الصفحة
            </h1>
            <p className="text-sm text-[#6D6258] leading-relaxed mb-6">
              واجهنا مشكلة تقنية أثناء الاتصال ببيانات الكتاب. يمكنك إعادة المحاولة لتحديث الصفحة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#881337] text-white hover:bg-[#6B0F2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
