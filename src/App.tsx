import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BookCover } from './components/BookCover';
import { BookSpread } from './components/BookSpread';
import { LightboxModal } from './components/LightboxModal';
import { STARTER_BOOK, STARTER_PAGES } from './data/starterBook';
import {
  fetchBookById,
  fetchUserBook,
} from './lib/bookService';
import { BookData, MemoryPageData, VALID_ID_PATTERN } from './types/memory';

type ViewMode = 'cover' | 'book';

const LOCAL_STORAGE_KEY = 'love_memory_book_draft_v1';
const OPENING_SONG_SRC = '/assets/aistudio/opening-song.mp3';

function loadLocalBook(): { book: BookData; pages: MemoryPageData[] } {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { book?: BookData; pages?: MemoryPageData[] };
      if (parsed.book && Array.isArray(parsed.pages)) {
        return { book: parsed.book, pages: parsed.pages };
      }
    }
  } catch {
    // Fallback cleanly to curated starter book
  }
  return { book: STARTER_BOOK, pages: STARTER_PAGES };
}

function hasLocalDraft(): boolean {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { book?: BookData; pages?: MemoryPageData[] };
    return Boolean(parsed.book && Array.isArray(parsed.pages));
  } catch {
    return false;
  }
}

function saveLocalBook(book: BookData, pages: MemoryPageData[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ book, pages }));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

async function persistBookSnapshot(book: BookData, pages: MemoryPageData[]) {
  try {
    await fetch('/api/book-snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ book, pages }),
    });
  } catch {
    // Best-effort server backup
  }
}

async function fetchBookSnapshot(): Promise<{ book: BookData; pages: MemoryPageData[] } | null> {
  try {
    const res = await fetch('/api/book-snapshot');
    if (!res.ok) return null;
    const data = (await res.json()) as { book?: BookData; pages?: MemoryPageData[] };
    if (data.book && Array.isArray(data.pages)) {
      return { book: data.book, pages: data.pages };
    }
    return null;
  } catch {
    return null;
  }
}

function LoveMemoryBookApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [book, setBook] = useState<BookData>(() => loadLocalBook().book);
  const [pages, setPages] = useState<MemoryPageData[]>(() => loadLocalBook().pages);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isLoadingBook, setIsLoadingBook] = useState(true);
  const [sharedBookMissing, setSharedBookMissing] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>('cover');
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [isMobileSinglePage, setIsMobileSinglePage] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  const [zoomPage, setZoomPage] = useState<MemoryPageData | null>(null);
  const songRef = useRef<HTMLAudioElement | null>(null);

  const sharedBookId = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('book');
    return id && VALID_ID_PATTERN.test(id) ? id : null;
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileSinglePage(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function syncBook() {
      setIsLoadingBook(true);
      setSharedBookMissing(false);

      if (sharedBookId) {
        try {
          const result = await fetchBookById(sharedBookId, user?.uid ?? null);
          if (cancelled) return;
          if (result) {
            setBook(result.book);
            setPages(result.pages);
            setIsCloudSynced(true);
          } else {
            setSharedBookMissing(true);
          }
        } catch {
          if (!cancelled) setSharedBookMissing(true);
        } finally {
          if (!cancelled) setIsLoadingBook(false);
        }
        return;
      }

      if (hasLocalDraft()) {
        const local = loadLocalBook();
        void persistBookSnapshot(local.book, local.pages);
        if (!cancelled) {
          setBook(local.book);
          setPages(local.pages);
          setIsCloudSynced(false);
          setIsLoadingBook(false);
        }
        return;
      }

      const remoteSnapshot = await fetchBookSnapshot();
      if (cancelled) return;
      if (remoteSnapshot) {
        saveLocalBook(remoteSnapshot.book, remoteSnapshot.pages);
        setBook(remoteSnapshot.book);
        setPages(remoteSnapshot.pages);
        setIsCloudSynced(false);
        setIsLoadingBook(false);
        return;
      }

      if (user) {
        try {
          const existing = await fetchUserBook(user.uid);
          if (cancelled) return;
          if (existing) {
            saveLocalBook(existing.book, existing.pages);
            setBook(existing.book);
            setPages(existing.pages);
            setIsCloudSynced(true);
            setIsLoadingBook(false);
            return;
          }
        } catch {
          // Fall back cleanly to curated starter book
        }
      }

      if (!cancelled) {
        const local = loadLocalBook();
        setBook(local.book);
        setPages(local.pages);
        setIsCloudSynced(false);
        setIsLoadingBook(false);
      }
    }

    syncBook();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, sharedBookId]);

  const canEdit = false;

  const startOpeningSong = (restart = false) => {
    const songEl = songRef.current;
    if (!songEl) return;
    if (restart && songEl.currentTime > 0.2) {
      try {
        songEl.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is loaded
      }
    }
    songEl.muted = false;
    songEl.volume = 0.9;
    const playPromise = songEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  const handleOpenBook = () => {
    startOpeningSong(true);
    setSpreadIndex(0);
    setViewMode('book');
  };

  const handleBackToCover = () => {
    const songEl = songRef.current;
    if (songEl) {
      songEl.pause();
      try {
        songEl.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    }
    setViewMode('cover');
  };

  useEffect(() => {
    if (viewMode !== 'book') return;
    const songEl = songRef.current;
    if (!songEl || !songEl.paused) return;

    const tryUnlock = () => {
      if (!songEl.paused) {
        cleanup();
        return;
      }
      songEl.muted = false;
      songEl.volume = 0.9;
      songEl
        .play()
        .then(() => {
          cleanup();
        })
        .catch(() => {});
    };

    const cleanup = () => {
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('touchstart', tryUnlock);
      window.removeEventListener('click', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };

    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('touchstart', tryUnlock, { passive: true });
    window.addEventListener('click', tryUnlock);
    window.addEventListener('keydown', tryUnlock);

    return cleanup;
  }, [viewMode]);

  const handleCreateOwnBook = () => {
    window.location.href = '/';
  };

  const noopAsync = async () => {};
  const noop = () => {};

  if (sharedBookMissing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF8F3] px-6 text-center">
        <div className="max-w-md w-full bg-[#F7F2E9] border border-[#E2D8C7] rounded-xl p-8">
          <h1 className="font-book-serif text-2xl font-bold text-[#261F1A] mb-2">
            هذا الكتاب غير متاح للمشاهدة
          </h1>
          <p className="text-sm text-[#6D6258] leading-relaxed mb-6">
            قد يكون الرابط غير صحيح أو قام صاحب الكتاب بإيقاف المشاركة العامة.
          </p>
          <button
            type="button"
            onClick={handleCreateOwnBook}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#881337] text-white hover:bg-[#6B0F2B] transition-colors cursor-pointer"
          >
            العودة وإنشاء كتابي
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center relative py-6">
      <main className="w-full flex items-center justify-center">
        {isLoadingBook ? (
          <div className="px-6 py-20 text-center text-sm text-[#6D6258]">
            جاري فتح الكتاب...
          </div>
        ) : viewMode === 'cover' ? (
          <BookCover
            book={book}
            pageCount={pages.length + 1}
            canEdit={canEdit}
            isCloudSynced={isCloudSynced}
            onOpenBook={handleOpenBook}
            onUpdateCoverImage={noopAsync}
          />
        ) : (
          <BookSpread
            book={book}
            pages={pages}
            currentSpreadIndex={spreadIndex}
            isMobileSinglePage={isMobileSinglePage}
            canEdit={canEdit}
            isCloudSynced={isCloudSynced}
            onChangeSpread={setSpreadIndex}
            onBackToCover={handleBackToCover}
            onToggleFavorite={noop}
            onEditPage={noop}
            onDeletePage={noop}
            onAddPage={noop}
            onZoomMedia={setZoomPage}
            onSaveClosing={noopAsync}
          />
        )}
      </main>

      <audio
        ref={songRef}
        src={OPENING_SONG_SRC}
        loop
        preload="auto"
        aria-hidden="true"
      />

      <LightboxModal page={zoomPage} onClose={() => setZoomPage(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LoveMemoryBookApp />
    </ErrorBoundary>
  );
}
