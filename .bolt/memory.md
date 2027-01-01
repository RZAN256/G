# Project memory

## Product intent & audience

- Educational summary ordering service: users submit summary requests and track status; admins manage requests and upload PDF deliverables.
- Mobile-first, Arabic-speaking audience; RTL layout.
- Two roles: customer (submits/tracks own requests, downloads PDFs) and admin (views pending requests, uploads PDFs, marks requests "ready").

## Brand personality & voice

- Arabic UI; friendly, service-oriented tone (e.g., "دخول الآدمن", "جاهز").
- Product/brand referred to as "Mida" in admin credentials context.

## Visual design & UX direction

- Dark gradient aesthetic throughout, mobile-first responsive.
- Admin access intentionally low-profile: small "دخول الآدمن" link in footer near copyright, plus `#/admin` route.
- Admin panel kept minimal: requests list only (pending/all filter), per-request PDF upload + "ready" status buttons, logout, and back-to-customer link.
- Customer flow: submit request → see own requests only (device-scoped) → download PDF via short-lived secure link when ready.
- Icons from lucide-react; no extra UI/icon packages.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, JSX, `@/` path alias; hash-based routing (`#/admin`).
- Backend: Supabase (chosen over Firebase as available in environment); stores requests and PDF files.
- Auth: admin login required for admin panel; credentials are stored securely — never keep actual email/password values in memory.
- Per-device scoping: customers see/download only their own requests; cross-device access verified in testing.
- Downloads use temporary secure (signed) links rather than permanent public URLs.
- Flat (non-nested) Supabase responses; download logic must handle flat payload shape (past bug).
- Testing standard: verify real flows end-to-end (submit, auth, upload, cross-device download), not just build success.

## Open questions & assumptions

- Assumed per-device identity (device ID) is sufficient for customer scoping; no customer login exists yet.
- Admin credentials are hard to change/rotate — unclear if a proper admin account management flow is needed.
- Whether customers should get notifications when requests become "ready" is undecided.
- Retention/expiry policy for uploaded PDFs and signed links not yet defined.