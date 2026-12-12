# Adopt Me — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`users/{uid}`, `sellers`, `orders`, `reviews`, `payouts`, `adoptionApplications`) MUST store the authenticated caller's `request.auth.uid` in its ownership field and forbid mutating that ownership field after creation.
2. **Email Verification**: All mutations by non-admin users require `request.auth.token.email_verified == true`.
3. **No Self-Admin or Self-Approval**: Users cannot assign themselves `'admin'` roles or set `sellers.status` to `'approved'`—only the bootstrapped admin (`chrisnaangelicaesparagoza@gmail.com` verified) or `/admins/{uid}` members can approve/reject sellers or edit platform commission rates.
4. **Rejected Seller Listing Protection**: Products and services owned by rejected/pending sellers (`sellerStatus != 'approved'`) cannot be listed publicly, and rejected sellers cannot create new products or services.
5. **PII Isolation**: Emails, phones, and street addresses live strictly in owner/admin-only subcollections (`users/{uid}/private/info`, `orders/{orderId}/shipping/details`) or owner/admin-restricted `adoptionApplications`.
6. **Temporal Integrity & Bounded Payloads**: All `createdAt` / `updatedAt` timestamps must match `request.time`, all document IDs must match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and all strings/arrays have strict upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Ghost Field / Shadow Update**: `POST /users/{uid}` with `{ ..., isAdmin: true }`.
2. **Self-Approved Seller**: `POST /sellers/{id}` with `{ status: 'approved', ownerUid: callerUid }`.
3. **Spoofed Owner on Order**: `POST /orders/{id}` with `{ customerUid: 'other-user-uid' }`.
4. **Unverified Email Token**: Write attempt where `request.auth.token.email_verified == false`.
5. **Admin Email Spoof**: Write to `/config/platform` with `{ email: 'chrisnaangelicaesparagoza@gmail.com', email_verified: false }`.
6. **PII Snooping (Orders Shipping)**: `GET /orders/{id}/shipping/details` by a signed-in user who is neither the order's `customerUid` nor admin.
7. **PII Snooping (User Private Info)**: `GET /users/{otherUid}/private/info` by another user.
8. **ID Poisoning**: `POST /products/bad$id/../../../etc` or 1.5KB ID string.
9. **Rejected Seller Bypass**: `POST /products/{id}` referencing a `sellerId` whose `/sellers/{sellerId}.status == 'rejected'`.
10. **Terminal State Violation (Adoption)**: `PATCH /pets/{id}` changing `status` back from `'Adopted'` to `'Available'` by a non-admin.
11. **Zero-Commission Tampering**: `POST /adoptionApplications/{id}` with `{ platformCommission: 15 }`.
12. **Blanket List Scraping**: `LIST /orders` or `LIST /adoptionApplications` without `customerUid == uid` / `applicantUid == uid` constraint.
