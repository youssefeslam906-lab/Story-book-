export type CoverTheme = 'burgundy' | 'espresso' | 'sage' | 'midnight';
export type MediaType = 'image' | 'video';

export interface BookData {
  id: string;
  title: string;
  subtitle: string;
  coupleNames: string;
  startDate: string;
  coverTheme: CoverTheme;
  coverImageUrl?: string;
  ownerId: string;
  isPublic: boolean;
  closingTitle?: string;
  closingMessage?: string;
  signatureUrl?: string;
}

export interface MemoryPageData {
  id: string;
  bookId: string;
  ownerId: string;
  title: string;
  caption: string;
  memoryDate: string;
  location: string;
  mediaType: MediaType;
  mediaUrl: string;
  orderIndex: number;
  isFavorite: boolean;
}

// Validation limits synchronized with firebase-blueprint.json & firestore.rules
export const BOOK_LIMITS = {
  titleMax: 100,
  subtitleMax: 160,
  coupleNamesMax: 100,
  startDateMax: 60,
  coverImageUrlMax: 1000,
} as const;

export const CLOSING_LIMITS = {
  titleMax: 120,
  messageMax: 3000,
  signatureUrlMax: 1000,
} as const;

export const PAGE_LIMITS = {
  titleMax: 120,
  captionMax: 2000,
  memoryDateMax: 60,
  locationMax: 100,
  mediaUrlMax: 1000,
} as const;

export const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export const COVER_THEMES: Record<
  CoverTheme,
  {
    label: string;
    bgClass: string;
    spineClass: string;
    foilBorder: string;
    accentText: string;
  }
> = {
  burgundy: {
    label: 'عنابي كلاسيكي',
    bgClass: 'bg-[#5E162A]',
    spineClass: 'bg-[#420E1D]',
    foilBorder: 'border-[#D4B475]/55',
    accentText: 'text-[#EBD6A7]',
  },
  espresso: {
    label: 'بني جلد دافئ',
    bgClass: 'bg-[#3B2A22]',
    spineClass: 'bg-[#261B15]',
    foilBorder: 'border-[#D4B475]/55',
    accentText: 'text-[#EBD6A7]',
  },
  sage: {
    label: 'أخضر زيتوني هادئ',
    bgClass: 'bg-[#2C4238]',
    spineClass: 'bg-[#1D2D25]',
    foilBorder: 'border-[#DFC99B]/55',
    accentText: 'text-[#EFE4C8]',
  },
  midnight: {
    label: 'كحلي ليلي',
    bgClass: 'bg-[#1D283A]',
    spineClass: 'bg-[#111926]',
    foilBorder: 'border-[#D7BA83]/55',
    accentText: 'text-[#EDE0C4]',
  },
};
