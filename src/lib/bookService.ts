import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from './firestoreError';
import {
  BOOK_LIMITS,
  BookData,
  CLOSING_LIMITS,
  CoverTheme,
  MediaType,
  MemoryPageData,
  PAGE_LIMITS,
} from '../types/memory';

function clampText(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${random}`;
}

export async function fetchUserBook(uid: string): Promise<{ book: BookData; pages: MemoryPageData[] } | null> {
  const booksPath = 'books';
  try {
    const q = query(collection(db, booksPath), where('ownerId', '==', uid), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) {
      return null;
    }
    const bookDoc = snap.docs[0];
    const data = bookDoc.data();
    const book: BookData = {
      id: bookDoc.id,
      title: String(data.title || 'كتاب ذكرياتنا'),
      subtitle: String(data.subtitle || ''),
      coupleNames: String(data.coupleNames || ''),
      startDate: String(data.startDate || ''),
      coverTheme: (data.coverTheme as CoverTheme) || 'burgundy',
      coverImageUrl: typeof data.coverImageUrl === 'string' ? data.coverImageUrl : '',
      ownerId: String(data.ownerId),
      isPublic: Boolean(data.isPublic),
      closingTitle: typeof data.closingTitle === 'string' ? data.closingTitle : '',
      closingMessage: typeof data.closingMessage === 'string' ? data.closingMessage : '',
      signatureUrl: typeof data.signatureUrl === 'string' ? data.signatureUrl : '',
    };
    const pages = await fetchBookPages(book.id, book.isPublic, uid);
    return { book, pages };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, booksPath);
  }
}

export async function fetchBookById(
  bookId: string,
  currentUid: string | null
): Promise<{ book: BookData; pages: MemoryPageData[] } | null> {
  const bookPath = `books/${bookId}`;
  try {
    const snap = await getDoc(doc(db, 'books', bookId));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    const book: BookData = {
      id: snap.id,
      title: String(data.title || 'كتاب ذكرياتنا'),
      subtitle: String(data.subtitle || ''),
      coupleNames: String(data.coupleNames || ''),
      startDate: String(data.startDate || ''),
      coverTheme: (data.coverTheme as CoverTheme) || 'burgundy',
      coverImageUrl: typeof data.coverImageUrl === 'string' ? data.coverImageUrl : '',
      ownerId: String(data.ownerId),
      isPublic: Boolean(data.isPublic),
      closingTitle: typeof data.closingTitle === 'string' ? data.closingTitle : '',
      closingMessage: typeof data.closingMessage === 'string' ? data.closingMessage : '',
      signatureUrl: typeof data.signatureUrl === 'string' ? data.signatureUrl : '',
    };
    const pages = await fetchBookPages(book.id, book.isPublic, currentUid);
    return { book, pages };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, bookPath);
  }
}

export async function fetchBookPages(
  bookId: string,
  isPublic: boolean,
  currentUid: string | null
): Promise<MemoryPageData[]> {
  const pagesPath = `books/${bookId}/pages`;
  try {
    const q = isPublic
      ? query(collection(db, 'books', bookId, 'pages'), limit(100))
      : query(
          collection(db, 'books', bookId, 'pages'),
          where('ownerId', '==', currentUid || ''),
          limit(100)
        );
    const snap = await getDocs(q);
    const pages: MemoryPageData[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        bookId: String(data.bookId),
        ownerId: String(data.ownerId),
        title: String(data.title),
        caption: String(data.caption),
        memoryDate: String(data.memoryDate || ''),
        location: String(data.location || ''),
        mediaType: (data.mediaType as MediaType) || 'image',
        mediaUrl: String(data.mediaUrl),
        orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : 0,
        isFavorite: Boolean(data.isFavorite),
      };
    });
    return pages.sort((a, b) => a.orderIndex - b.orderIndex);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, pagesPath);
  }
}

export async function createBookWithPages(
  uid: string,
  draftBook: Omit<BookData, 'id' | 'ownerId'>,
  initialPages: Omit<MemoryPageData, 'id' | 'bookId' | 'ownerId'>[]
): Promise<{ book: BookData; pages: MemoryPageData[] }> {
  const bookId = generateId('book');
  const bookPath = `books/${bookId}`;

  const cleanBook: BookData = {
    id: bookId,
    title: clampText(draftBook.title || 'كتاب ذكرياتنا', BOOK_LIMITS.titleMax) || 'كتاب ذكرياتنا',
    subtitle: clampText(draftBook.subtitle || '', BOOK_LIMITS.subtitleMax),
    coupleNames:
      clampText(draftBook.coupleNames || 'نحن معاً', BOOK_LIMITS.coupleNamesMax) || 'نحن معاً',
    startDate: clampText(draftBook.startDate || '', BOOK_LIMITS.startDateMax),
    coverTheme: draftBook.coverTheme || 'burgundy',
    coverImageUrl: clampText(draftBook.coverImageUrl || '', BOOK_LIMITS.coverImageUrlMax),
    ownerId: uid,
    isPublic: Boolean(draftBook.isPublic),
    closingTitle: clampText(draftBook.closingTitle || '', CLOSING_LIMITS.titleMax),
    closingMessage: clampText(draftBook.closingMessage || '', CLOSING_LIMITS.messageMax),
    signatureUrl: clampText(draftBook.signatureUrl || '', CLOSING_LIMITS.signatureUrlMax),
  };

  try {
    await setDoc(doc(db, 'books', bookId), {
      title: cleanBook.title,
      subtitle: cleanBook.subtitle,
      coupleNames: cleanBook.coupleNames,
      startDate: cleanBook.startDate,
      coverTheme: cleanBook.coverTheme,
      coverImageUrl: cleanBook.coverImageUrl,
      ownerId: uid,
      isPublic: cleanBook.isPublic,
      closingTitle: cleanBook.closingTitle,
      closingMessage: cleanBook.closingMessage,
      signatureUrl: cleanBook.signatureUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const createdPages: MemoryPageData[] = [];
    if (initialPages.length > 0) {
      const batch = writeBatch(db);
      initialPages.slice(0, 20).forEach((page, index) => {
        const pageId = generateId('page');
        const cleanPage: MemoryPageData = {
          id: pageId,
          bookId,
          ownerId: uid,
          title: clampText(page.title || 'ذكرى جميلة', PAGE_LIMITS.titleMax) || 'ذكرى جميلة',
          caption: clampText(page.caption || '', PAGE_LIMITS.captionMax),
          memoryDate: clampText(page.memoryDate || '', PAGE_LIMITS.memoryDateMax),
          location: clampText(page.location || '', PAGE_LIMITS.locationMax),
          mediaType: page.mediaType === 'video' ? 'video' : 'image',
          mediaUrl: clampText(page.mediaUrl, PAGE_LIMITS.mediaUrlMax),
          orderIndex: index,
          isFavorite: Boolean(page.isFavorite),
        };
        createdPages.push(cleanPage);
        batch.set(doc(db, 'books', bookId, 'pages', pageId), {
          bookId,
          ownerId: uid,
          title: cleanPage.title,
          caption: cleanPage.caption,
          memoryDate: cleanPage.memoryDate,
          location: cleanPage.location,
          mediaType: cleanPage.mediaType,
          mediaUrl: cleanPage.mediaUrl,
          orderIndex: cleanPage.orderIndex,
          isFavorite: cleanPage.isFavorite,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    return { book: cleanBook, pages: createdPages };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, bookPath);
  }
}

export async function updateBookDetails(
  bookId: string,
  updates: Pick<
    BookData,
    'title' | 'subtitle' | 'coupleNames' | 'startDate' | 'coverTheme' | 'coverImageUrl' | 'isPublic'
  >
): Promise<void> {
  const bookPath = `books/${bookId}`;
  try {
    await updateDoc(doc(db, 'books', bookId), {
      title: clampText(updates.title || 'كتاب ذكرياتنا', BOOK_LIMITS.titleMax) || 'كتاب ذكرياتنا',
      subtitle: clampText(updates.subtitle || '', BOOK_LIMITS.subtitleMax),
      coupleNames:
        clampText(updates.coupleNames || 'نحن معاً', BOOK_LIMITS.coupleNamesMax) || 'نحن معاً',
      startDate: clampText(updates.startDate || '', BOOK_LIMITS.startDateMax),
      coverTheme: updates.coverTheme,
      coverImageUrl: clampText(updates.coverImageUrl || '', BOOK_LIMITS.coverImageUrlMax),
      isPublic: Boolean(updates.isPublic),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, bookPath);
  }
}

export async function updateBookCoverImage(bookId: string, coverImageUrl: string): Promise<void> {
  const bookPath = `books/${bookId}`;
  try {
    await updateDoc(doc(db, 'books', bookId), {
      coverImageUrl: clampText(coverImageUrl || '', BOOK_LIMITS.coverImageUrlMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, bookPath);
  }
}

export async function updateClosingLetter(
  bookId: string,
  updates: { closingTitle: string; closingMessage: string; signatureUrl: string }
): Promise<void> {
  const bookPath = `books/${bookId}`;
  try {
    await updateDoc(doc(db, 'books', bookId), {
      closingTitle: clampText(updates.closingTitle || '', CLOSING_LIMITS.titleMax),
      closingMessage: clampText(updates.closingMessage || '', CLOSING_LIMITS.messageMax),
      signatureUrl: clampText(updates.signatureUrl || '', CLOSING_LIMITS.signatureUrlMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, bookPath);
  }
}

export async function createMemoryPage(
  bookId: string,
  uid: string,
  page: Omit<MemoryPageData, 'id' | 'bookId' | 'ownerId'>
): Promise<MemoryPageData> {
  const pageId = generateId('page');
  const pagePath = `books/${bookId}/pages/${pageId}`;
  const cleanPage: MemoryPageData = {
    id: pageId,
    bookId,
    ownerId: uid,
    title: clampText(page.title, PAGE_LIMITS.titleMax) || 'ذكرى جميلة',
    caption: clampText(page.caption || '', PAGE_LIMITS.captionMax),
    memoryDate: clampText(page.memoryDate, PAGE_LIMITS.memoryDateMax),
    location: clampText(page.location, PAGE_LIMITS.locationMax),
    mediaType: page.mediaType === 'video' ? 'video' : 'image',
    mediaUrl: clampText(page.mediaUrl, PAGE_LIMITS.mediaUrlMax),
    orderIndex: Math.max(0, Math.min(10000, Math.round(page.orderIndex))),
    isFavorite: Boolean(page.isFavorite),
  };

  try {
    await setDoc(doc(db, 'books', bookId, 'pages', pageId), {
      bookId: cleanPage.bookId,
      ownerId: cleanPage.ownerId,
      title: cleanPage.title,
      caption: cleanPage.caption,
      memoryDate: cleanPage.memoryDate,
      location: cleanPage.location,
      mediaType: cleanPage.mediaType,
      mediaUrl: cleanPage.mediaUrl,
      orderIndex: cleanPage.orderIndex,
      isFavorite: cleanPage.isFavorite,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return cleanPage;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, pagePath);
  }
}

export async function updateMemoryPage(
  bookId: string,
  pageId: string,
  updates: Pick<
    MemoryPageData,
    'title' | 'caption' | 'memoryDate' | 'location' | 'mediaType' | 'mediaUrl' | 'orderIndex' | 'isFavorite'
  >
): Promise<void> {
  const pagePath = `books/${bookId}/pages/${pageId}`;
  try {
    await updateDoc(doc(db, 'books', bookId, 'pages', pageId), {
      title: clampText(updates.title, PAGE_LIMITS.titleMax) || 'ذكرى جميلة',
      caption: clampText(updates.caption || '', PAGE_LIMITS.captionMax),
      memoryDate: clampText(updates.memoryDate, PAGE_LIMITS.memoryDateMax),
      location: clampText(updates.location, PAGE_LIMITS.locationMax),
      mediaType: updates.mediaType === 'video' ? 'video' : 'image',
      mediaUrl: clampText(updates.mediaUrl, PAGE_LIMITS.mediaUrlMax),
      orderIndex: Math.max(0, Math.min(10000, Math.round(updates.orderIndex))),
      isFavorite: Boolean(updates.isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, pagePath);
  }
}

export async function togglePageFavorite(
  bookId: string,
  pageId: string,
  isFavorite: boolean
): Promise<void> {
  const pagePath = `books/${bookId}/pages/${pageId}`;
  try {
    await updateDoc(doc(db, 'books', bookId, 'pages', pageId), {
      isFavorite,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, pagePath);
  }
}

export async function deleteMemoryPage(bookId: string, pageId: string): Promise<void> {
  const pagePath = `books/${bookId}/pages/${pageId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId, 'pages', pageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, pagePath);
  }
}
