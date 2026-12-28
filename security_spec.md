# SBraille Cloud Library, Bookmarks & Permanent User Directory — Firestore Security Specification

## Data Invariants
1. **Strict Per-User Isolation**: Only an authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read or write `/users/{userId}`, `/users/{userId}/documents/{docId}`, or `/users/{userId}/documents/{docId}/bookmarks/{bookmarkId}`. Verified Admins (`akabbraillepress@gmail.com`, `rjssz@live.com`, or listed in `/admins/{uid}`) may read `/users/{userId}` metadata so legacy cloud profiles remain visible in the Admin Panel.
2. **Master Gate for Bookmarks**: A bookmark document under `/users/{userId}/documents/{docId}/bookmarks/{bookmarkId}` cannot be created, read, updated, or deleted unless the parent `/users/{userId}/documents/{docId}` exists and has `ownerId == request.auth.uid`.
3. **Permanent User Directory & Zero Self-Elevation**: Verified users can create their own `/user_directory/{userId}` record ONLY with `profileId == 'personal-trial'`, `status == 'active'`, `proUpgradeStatus in ['none', 'pending']`, `durationUnit == 'unlimited'`, and `email` matching their verified token email. On update, regular users can ONLY edit profile contact fields or submit a Pro upgrade request (`proUpgradeStatus: 'pending'`); they can never modify `profileId`, `status`, `durationValue`, `durationUnit`, `accessExpiresAt`, `accessCode`, `banReason`, `adminNotes`, `email`, `ownerId`, or `createdAt`.
4. **Admin-Only License Grants & Pre-Approvals**: `/license_grants/{grantId}` can ONLY be created, updated, or deleted by a verified Admin (`isAdmin()`). A verified user may read/query ONLY the grant whose `email` strictly matches their own verified `request.auth.token.email.lower()`.
5. **Immutable Admin Allowlist**: `/admins/{userId}` cannot be written, updated, deleted, or listed from client SDKs; a user may only `get` their own document ID to check admin membership.
6. **Immutable Ownership & Strict Timestamps**: `ownerId`, `docId` (on bookmarks), and `createdAt` can never change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on every write.
7. **Strict Payload Boundaries**: Every string enforces explicit `.size()` limits matching `firebase-blueprint.json`, every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and no shadow/undeclared keys are permitted.

## Adversarial Payloads ("Dirty Dozen" + Directory & Grant Attacks — All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/uid1/documents/doc1` with `auth == null`.
2. **Cross-User Document Read**: Authenticated `uid2` reads `/users/uid1/documents/doc1`.
3. **Unverified Email Write**: Authenticated `uid1` with `email_verified: false` creates `/users/uid1/documents/doc1`.
4. **Identity Spoofing on Create**: `uid1` creates `/users/uid1/documents/doc1` with `ownerId: "uid2"`.
5. **Shadow / Ghost Field Injection**: `uid1` creates `/users/uid1/documents/doc1` with extra key `isAdmin: true`.
6. **ID Poisoning**: `uid1` creates `/users/uid1/documents/../../evil$id` with invalid characters or length > 128.
7. **Title Overflow / Empty Title**: `uid1` creates document with `title: ""` or `title` > 200 chars.
8. **Invalid Enum Value**: `uid1` creates document with `editorMode: "admin"` or `directBrailleFormat: "raw"`.
9. **Client Timestamp Forgery**: `uid1` creates document with a backdated `createdAt` != `request.time`.
10. **Immutable Field Tampering**: `uid1` updates document attempting to change `ownerId` or `createdAt`.
11. **Orphaned Bookmark Write**: `uid1` creates `/users/uid1/documents/nonexistent/bookmarks/bm1`.
12. **Value Poisoning on Update**: `uid1` updates `lastLine: -5` or `title: 12345` (wrong type / out of range).
13. **Self-Elevation to Pro on Create**: Regular user `uid1` creates `/user_directory/uid1` with `profileId: "full-access"`.
14. **Self-Elevation to Pro on Update**: Regular user `uid1` updates `/user_directory/uid1` changing `profileId` or `accessExpiresAt`.
15. **Admin Email Spoofing**: User with `email: "akabbraillepress@gmail.com"` and `email_verified: false` attempts to list `/user_directory`.
16. **Cross-User Directory Scraping**: Non-admin user `uid2` lists `/user_directory` or gets `/user_directory/uid1`.
17. **Unauthorized License Grant Forgery**: Regular user `uid1` creates `/license_grants/grant_1` with `profileId: "full-access"`.
18. **Cross-Email License Grant Scraping**: Non-admin user `uid1` (`a@b.com`) lists `/license_grants` without matching `email == "a@b.com"`.
19. **Admin Allowlist Escalation**: Non-admin user `uid1` writes `/admins/uid1`.
