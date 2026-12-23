# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability, privacy issue, or Firestore rules gap in SBraille, please **do not** disclose it in a public GitHub issue.

Please contact the SBraille maintainer directly:

- **Email:** rjssz@live.com
- **Subject:** `[SBraille Security] Brief summary`

Include steps to reproduce, the affected component or endpoint, and any suggested mitigation.

## Security Practices

- All secrets (`GEMINI_API_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, SMTP/Resend credentials) stay strictly server-side in environment variables and are never exposed to client code.
- `.env*` files are excluded from version control; only `.env.example` with blank/placeholder keys is committed.
- Firestore access is governed by `firestore.rules` and verified with `firestore.rules.test.ts`.
- Never use `window.alert`, unsafe HTML injection, or hardcoded credentials.
