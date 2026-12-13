/**
 * Security Rules Verification Suite (Dirty Dozen Payloads)
 * Reference specification for /books/{bookId} and /books/{bookId}/pages/{pageId}.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Book Create',
    operation: 'create',
    path: '/books/book_unauth',
    expected: 'PERMISSION_DENIED',
    payload: { title: 'Test', ownerId: 'someone' },
  },
  {
    id: 2,
    name: 'Identity Spoofing on Book Create',
    operation: 'create',
    path: '/books/book_spoof',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'victim_uid', title: 'Spoofed' },
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/books/book_unverified',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'unverified_uid', title: 'Unverified' },
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Create',
    operation: 'create',
    path: '/books/book_shadow',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_a', title: 'Book', isAdmin: true },
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Update',
    operation: 'update',
    path: '/books/book_a',
    expected: 'PERMISSION_DENIED',
    payload: { title: 'Updated', ghostField: 'evil' },
  },
  {
    id: 6,
    name: 'Immutable OwnerId Tampering',
    operation: 'update',
    path: '/books/book_a',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_b' },
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/books/book_time',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 8,
    name: 'Resource Poisoning Oversized Caption',
    operation: 'create',
    path: '/books/book_a/pages/page_1',
    expected: 'PERMISSION_DENIED',
    payload: { caption: 'x'.repeat(2500) },
  },
  {
    id: 9,
    name: 'Orphaned Page Creation',
    operation: 'create',
    path: '/books/missing_book/pages/page_1',
    expected: 'PERMISSION_DENIED',
    payload: { bookId: 'missing_book', title: 'Orphan' },
  },
  {
    id: 10,
    name: 'Cross-Tenant Page Creation',
    operation: 'create',
    path: '/books/user_b_book/pages/page_1',
    expected: 'PERMISSION_DENIED',
    payload: { bookId: 'user_b_book', ownerId: 'user_a' },
  },
  {
    id: 11,
    name: 'Value Poisoning Invalid MediaType',
    operation: 'update',
    path: '/books/book_a/pages/page_1',
    expected: 'PERMISSION_DENIED',
    payload: { mediaType: 'executable' },
  },
  {
    id: 12,
    name: 'Blanket List Scraping on Books',
    operation: 'list',
    path: '/books',
    expected: 'PERMISSION_DENIED',
  },
];
