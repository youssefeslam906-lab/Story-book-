# Firestore Security Specification — Love Memory Book

## 1. Data Invariants
1. A `Book` document must have a valid `ownerId` matching the authenticated, email-verified user (`request.auth.uid`), valid string lengths bounded per `firebase-blueprint.json`, and server-enforced `createdAt`/`updatedAt` timestamps (`request.time`).
2. A `MemoryPage` document under `/books/{bookId}/pages/{pageId}` cannot exist without an existing parent `Book` at `/books/{bookId}` whose `ownerId` equals `request.auth.uid`, and `page.bookId` must equal `{bookId}` and `page.ownerId` must equal `request.auth.uid`.
3. `ownerId`, `bookId`, and `createdAt` are immutable once created.
4. `allow list` on `/books` is strictly restricted to `resource.data.ownerId == request.auth.uid` (no blanket reads).
5. Public reading (`get` on `/books/{bookId}` and `get`/`list` on `/books/{bookId}/pages/{pageId}`) is granted only when `isPublic == true` on the parent book; writes always require verified ownership.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Book Create**: Anonymous request attempts `setDoc(/books/b1, ...)` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User A attempts `setDoc(/books/b1, { ownerId: "userB", ... })` -> `PERMISSION_DENIED`.
3. **Unverified Email Create**: Signed-in user with `email_verified: false` attempts `setDoc(/books/b1, ...)` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: User A sends `{ ..., isAdmin: true }` in book payload -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **Shadow Update Injection**: User A updates book with extra field `{ title: "New", hacked: true }` -> `PERMISSION_DENIED`.
6. **Immutable Owner Tampering**: User A updates `/books/b1` changing `ownerId` to `"userB"` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: User A sends a backdated `createdAt` or `updatedAt != request.time` -> `PERMISSION_DENIED`.
8. **Resource Poisoning (Oversized ID / String)**: User A creates `/books/{"a".repeat(200)}` or `caption` > 2000 chars -> `PERMISSION_DENIED`.
9. **Orphaned Page Injection**: User A creates `/books/nonexistent/pages/p1` -> `PERMISSION_DENIED` (`exists()` check).
10. **Cross-Tenant Page Injection**: User A creates page inside User B's book `/books/userB_book/pages/p1` -> `PERMISSION_DENIED` (Master Gate `get()`).
11. **Value Poisoning**: User A updates `mediaType` to `"audio"` or `orderIndex` to `"one"` -> `PERMISSION_DENIED` (`isValidMemoryPage`).
12. **Blanket List Scraping**: User B attempts `getDocs(collection(db, "books"))` without filtering for their own `ownerId` -> `PERMISSION_DENIED`.
