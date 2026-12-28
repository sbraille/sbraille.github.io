/**
 * Security TDD Specification for SBraille Firestore Rules
 * Documents the adversarial payloads (Dirty Dozen + Directory & License Grant attacks)
 * that MUST be rejected with PERMISSION_DENIED by firestore.rules.
 */
export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Unauthenticated document read',
    operation: 'get',
    path: '/users/user_a/documents/doc_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user document read',
    operation: 'get',
    path: '/users/user_a/documents/doc_1',
    auth: { uid: 'user_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: '/users/user_a/documents/doc_1',
    auth: { uid: 'user_a', email_verified: false },
    payload: { ownerId: 'user_a', title: 'Book 1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing ownerId on create',
    operation: 'create',
    path: '/users/user_a/documents/doc_2',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection (isAdmin)',
    operation: 'create',
    path: '/users/user_a/documents/doc_3',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Ghost', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Invalid document ID characters',
    operation: 'create',
    path: '/users/user_a/documents/bad$id!@#',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Empty or oversized title string',
    operation: 'create',
    path: '/users/user_a/documents/doc_4',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid editorMode enum',
    operation: 'create',
    path: '/users/user_a/documents/doc_5',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Enum Test', editorMode: 'superadmin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged client timestamp on create',
    operation: 'create',
    path: '/users/user_a/documents/doc_6',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Backdated', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable createdAt tampering on update',
    operation: 'update',
    path: '/users/user_a/documents/doc_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { createdAt: '2025-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned bookmark without existing parent document',
    operation: 'create',
    path: '/users/user_a/documents/missing_doc/bookmarks/bm_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', docId: 'missing_doc', label: 'Orphan' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value poisoning with negative line number',
    operation: 'update',
    path: '/users/user_a/documents/doc_1',
    auth: { uid: 'user_a', email_verified: true },
    payload: { lastLine: -10 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Self-elevation to Pro on user_directory create',
    operation: 'create',
    path: '/user_directory/user_a',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { ownerId: 'user_a', email: 'user@example.com', profileId: 'full-access' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Self-elevation to Pro on user_directory update',
    operation: 'update',
    path: '/user_directory/user_a',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { profileId: 'full-access', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Unverified Admin email spoof attempting to list user_directory',
    operation: 'list',
    path: '/user_directory',
    auth: { uid: 'evil_uid', email: 'akabbraillepress@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 16,
    name: 'Cross-user user_directory read',
    operation: 'get',
    path: '/user_directory/user_a',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 17,
    name: 'Regular user forging a license_grants record',
    operation: 'create',
    path: '/license_grants/grant_1',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { email: 'user@example.com', profileId: 'full-access' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 18,
    name: 'Regular user scraping license_grants without matching email',
    operation: 'list',
    path: '/license_grants',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 19,
    name: 'Regular user escalating into /admins allowlist',
    operation: 'create',
    path: '/admins/user_a',
    auth: { uid: 'user_a', email: 'user@example.com', email_verified: true },
    payload: { uid: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
];
