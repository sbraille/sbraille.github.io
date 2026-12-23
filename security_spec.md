# SBraille Cloud Library & Bookmarks — Firestore Security Specification

## Data Invariants
1. **Strict Per-User Isolation**: Only an authenticated, email-verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read or write `/users/{userId}`, `/users/{userId}/documents/{docId}`, or `/users/{userId}/documents/{docId}/bookmarks/{bookmarkId}`.
2. **Master Gate for Bookmarks**: A bookmark document under `/users/{userId}/documents/{docId}/bookmarks/{bookmarkId}` cannot be created, read, updated, or deleted unless the parent `/users/{userId}/documents/{docId}` exists and has `ownerId == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `docId` (on bookmarks), and `createdAt` can never change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on every write.
4. **Strict Payload Boundaries**: Every string enforces explicit `.size()` limits matching `firebase-blueprint.json`, every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and no shadow/undeclared keys are permitted.

## The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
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
