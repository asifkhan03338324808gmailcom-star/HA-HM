# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Only verified administrators (`email_verified == true` matching the bootstrapped owner email OR presence in `/admins/{uid}`) may create, update, or delete business records.
2. Public visitors may only read published `products`, `categories`, `announcements`, `gallery`, and the `settings/public` document. Private business collections (`customers`, `suppliers`, `purchases`, `sales`, `inventoryTransactions`, `transportBookings`, `vehicles`, `drivers`, `expenses`, `payments`, `invoices`, `orders`, `admins`) are strictly unreadable to non-admins.
3. Every document write validates exact allowed keys (`hasAll` + `hasOnly`), field types, numeric bounds, and string lengths.
4. Path document IDs must satisfy `^[a-zA-Z0-9_\-]+$` and max length 128.
5. `createdAt` and `updatedAt` timestamps must match `request.time`.
6. Users may never escalate their own `role` field in `/users/{userId}` or write to `/admins/{adminUid}` without already being an admin.
7. Admin password verification happens exclusively server-side (`server.ts`) using `crypto.scryptSync` with random per-password salt, `crypto.timingSafeEqual`, and HMAC-signed Bearer tokens stored in memory (never `localStorage`).

## 2. The "Dirty Dozen" Attack Payloads (All Rejected with PERMISSION_DENIED)
1. Unauthenticated read on `/customers/cust_1` -> DENIED (PII isolation)
2. Authenticated non-admin read on `/sales` list -> DENIED (admin gate)
3. Unverified email spoofing admin email on `/products/p1` create -> DENIED (`email_verified == true` required)
4. Non-admin creating `/admins/self_uid` -> DENIED (privilege escalation)
5. Non-admin updating `/users/self_uid` with `{ "role": "admin" }` -> DENIED (immutable role)
6. Admin creating `/products/bad$id!!` -> DENIED (`isValidId` path hardening)
7. Creating `/products/p1` with extra ghost field `{ "shadowFlag": true }` -> DENIED (`hasOnly` check)
8. Creating `/products/p1` with negative `sellingPrice: -50` -> DENIED (type/range check)
9. Creating `/products/p1` with 50,000-character `nameEn` -> DENIED (`size()` cap)
10. Creating `/products/p1` with forged past `createdAt` timestamp -> DENIED (`request.time` check)
11. Unauthenticated list query on `/products` without `where('published', '==', true)` -> DENIED (`resource.data.published == true`)
12. Deleting `/inventoryTransactions/tx_1` -> DENIED (immutable audit log)
