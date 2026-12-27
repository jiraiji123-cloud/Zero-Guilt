# Zero Guilt — Security Rules Specification

## Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
2. `/users/{userId}` contains PII (`email`, `phone`, `building`) and is strictly readable/writable only by `request.auth.uid == userId` (with `email_verified == true`) or verified `isAdmin()`.
3. `/users/{userId}/macro_logs/{logId}` and `/users/{userId}/meal_votes/{voteId}` require `isOwner(userId) || isAdmin()`, enforcing `uid == request.auth.uid` on create and immutability of `uid`/`createdAt` on update.
4. `/owner_settings/*`, `/kitchen_inventory/*`, and `/kitchen_issues/*` require verified `isAdmin()` (email `NavdeepSingh670@gmail.com` with `email_verified == true`, or doc in `/admins/{uid}`).
5. `/public_config/*` is publicly readable (`allow get`) so customers see live plan prices, and strictly writable only by `isAdmin()`.
6. All document IDs are validated with `isValidId()`, all strings enforce `.size()` bounds, and all timestamps enforce `== request.time`.

## Dirty Dozen Adversarial Payloads (all must fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/u123`.
2. Signed-in user `u1` attempting to read `/users/u2` (PII leak).
3. Signed-in user `u1` creating `/users/u1` with a ghost field `isAdmin: true`.
4. Signed-in user `u1` updating `/users/u1` to mutate immutable `createdAt`.
5. Unverified admin email spoof (`email: NavdeepSingh670@gmail.com, email_verified: false`) writing `/owner_settings/ai`.
6. Regular customer writing `/owner_settings/ai` with `model: "gemini-4-neon"`.
7. Regular customer writing `/public_config/pricing` to set `cutMonthly: 1`.
8. Signed-in user `u1` creating `/users/u1/macro_logs/l1` with `uid: "u2"`.
9. Signed-in user `u1` injecting a 1.5KB document ID in `/users/u1/macro_logs/{hugeId}`.
10. Signed-in user `u1` passing a forged past timestamp `createdAt` instead of `request.time`.
11. Regular customer listing `/kitchen_inventory` or `/kitchen_issues`.
12. Signed-in user `u1` updating `/users/u1/meal_votes/m1` with `vote: "invalid_enum"`.
