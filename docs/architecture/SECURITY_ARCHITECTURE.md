# Security Architecture

Part of the [PRD](../product/PRD.md) (section 21). Status: **proposed**. The role-by-area permission matrix is defined once in [PRD section 14](../product/PRD.md#14-user-roles-and-permissions); this document defines how it is enforced and tested. Nothing here has been applied to any system.

## 1. Threat model (summary)

| Threat | Example | Primary control |
|---|---|---|
| Unauthenticated data access | Using the public (anon) key to read bookings, customers, ledger | Default-deny RLS, no anon grants on base tables, RLS test suite as CI gate |
| Privilege escalation by staff | Operations user editing the ledger or their own role | `has_permission()` in every policy; role changes owner-only; last-owner guard |
| Double booking by race | Two staff confirm overlapping dates at once | Exclusion constraint; transactional functions |
| Public write abuse | Booking spam, fake leads, event flooding | Turnstile, throttling, idempotency, honeypot, validation, service-role-only insert path |
| Data tampering | Editing or deleting ledger or audit rows | Immutability triggers, revoked grants, reversals only |
| Secret leakage | Service role key in the frontend bundle or repo | Keys only in Edge Function secrets; secret scanning; no `.env` committed |
| Injection and XSS | Malicious content in CMS fields or imported images | Schema validation, restricted rich text, URL allowlist, CSP, SSRF guard on URL import |
| Customer data exposure | Handover photos or receipts reachable by URL | Private buckets, short-lived signed URLs, access logging |
| Account takeover | Stolen owner password | MFA for owner and finance, rate limits, invite-only accounts |
| Supply chain | Vulnerable dependency | Dependency scan in CI, lockfile, minimal dependencies |
| Cross-business contamination | Rental data written to trading system or vice versa | Separate projects and credentials; isolation CI check |

## 2. Identity and authorization

- **Authentication:** Supabase Auth, email and password, **sign-ups disabled**, invite-only; password reset by email; sessions with refresh-token revocation on sign-out; MFA (TOTP) enforced for owner and finance when the plan permits (AUTH-005).
- **Authorization model:** `staff_members(user_id, role, active)` plus `role_permissions(role, permission)`. `has_permission('bookings.write')` is a `SECURITY DEFINER` function with a fixed `search_path` that reads the caller's active role. RLS policies call it. Roles are *data*, so the final structure (D-01) changes seed rows, not code.
- **No customer accounts.** Customers never authenticate; public access is through narrow views and functions only.
- **Public (anon) surface (complete list):**
  - `SELECT` on: `public_vehicles`, `public_vehicle_images`, `public_vehicle_services`, `public_prices`, `public_publication` (live snapshot), `public_settings` (WhatsApp number, hours).
  - `EXECUTE` on: `get_busy_ranges`, `quote_booking`.
  - Booking requests and analytics events go through Edge Functions, **not** direct anon writes.
  - Everything else: no grant.

## 3. RLS and privilege plan

Conventions: RLS on all tables; policies named `<table>_<role-group>_<op>`; policies use `has_permission()`; views for narrowed reads; functions for writes that enforce rules.

| Object | anon | staff read | staff write | Notes |
|---|---|---|---|---|
| `staff_members`, `role_permissions` | none | own row; owner all | owner only | Role change audited |
| `business_settings` | public subset via view | by permission | owner, manager | |
| `pages`, `page_sections`, `media_assets`, `promotions`, `seo_settings` | none (public gets snapshot) | website permission | website permission | |
| `publications` | live row via view | website | via `publish()` only | immutable |
| `vehicles` (base) | none | operations+ | manager, owner | Internal fields (plate, VIN, odometer) never in public views |
| `vehicle_images`, `vehicle_services`, `vehicle_prices`, `price_tiers` | public views for published vehicles | by permission | manager, owner | |
| `vehicle_blocks` | none (ranges via function) | operations+ | via functions only | |
| `customers` | none | operations, manager, owner, finance (read) | operations, manager | PII; marketing has no access |
| `leads` | none | operations, manager, owner; marketing sees no contact fields via view | via function | |
| `bookings`, `booking_events` | none | operations, manager, owner, finance (read) | via `transition_booking` and functions only | No direct UPDATE of `status` |
| `handover_records` | none | operations, manager, owner | operations, manager | photos private |
| `payments` | none | operations (own entries), finance, owner, manager (read) | operations record; finance verify | verification posts to ledger |
| `ledger.*` | none | finance, owner (read); manager read reports | via `post_event` and `reverse_entry` only | **No UPDATE or DELETE grant to any role**; triggers block it even for owner |
| `expenses`, `bills`, `cash_accounts`, `bank_statement_lines` | none | finance, owner | finance | |
| `analytics.*` | none | marketing, manager, owner, finance (aggregates) | Edge Function only | raw events inaccessible except through views |
| `audit.audit_log` | none | owner (all), finance (finance entries) | triggers only | UPDATE and DELETE blocked for all |
| Storage `cms-media`, `vehicle-media` | read | read | website or fleet permission | file size and MIME limits; random names |
| Storage `handover-media`, `receipts` (private) | none | signed URL by permission | upload by permission | no public URL |

**Verification (SEC-001, TC-02-2).** A test harness runs as `anon`, as a non-staff authenticated user, and as each role, executing SELECT, INSERT, UPDATE and DELETE against **every** table, view, function and storage policy, comparing outcomes with a declared matrix file in the repository. It must be updated in the same pull request as any schema change and fails CI on any difference. This replaces reliance on dashboard inspection.

## 4. Data classification and retention

| Class | Examples | Controls | Retention (proposed; D-10, SEC-006) |
|---|---|---|---|
| Public | Published content, vehicle specs, prices | Public views | Until unpublished |
| Internal | Plate, VIN, notes, settings | Staff roles | Life of record |
| Personal (PII) | Customer name, phone, email, booking history | Role-limited, audit-logged, no PII in analytics events or notifications | Configurable period after last booking (default to be decided), then anonymise |
| Sensitive operational | Handover and return photos | Private bucket, signed URLs | Proposed 12 months after booking close (confirm) |
| Financial | Ledger, payments, receipts | Finance and owner only, immutable | Per accounting obligations (confirm with accountant) |
| Identity documents | KTP, driving licence images | **Not collected online by default**; if enabled (RENT-033): private bucket, owner/ops only, short signed URLs, access log, deletion schedule | Shortest necessary; decision D-10 |
| Analytics raw | Events, session identifiers | No IP stored, no PII, consent-gated | 90 days (A-09) |

Indonesian personal-data protection law obligations (consent, purpose, retention, data-subject requests, breach notification) **need verification by a qualified professional**; the figures above are placeholders for that review.

## 5. Public endpoint protection

| Endpoint | Controls |
|---|---|
| `submit-booking` (Edge Function) | Cloudflare Turnstile verification; schema validation; per-phone and per-IP-hash throttle; idempotency key; vehicle must be published and active; dates inside allowed window; server recomputes quote; honeypot; returns minimal data |
| `track` (Edge Function) | Taxonomy validation; payload size cap; throttle; bot user-agent filter; no IP persisted (used transiently for geo and throttle only); consent-state recorded |
| `import-image` (staff only) | Staff JWT with website permission; HTTPS only; DNS and redirect checks to block private and link-local addresses; content-type sniffing; size cap; stored in own bucket |
| `get_busy_ranges`, `quote_booking` | Read-only, no personal data, rate-limited at the edge; parameters validated |
| Netlify edge snapshot function | Reads one public view; no user input beyond path; cached |

## 6. Secrets, environments and supply chain

- Frontend bundle contains only the Supabase URL and publishable key and public IDs (Turnstile site key, GTM ID). **No secret ever reaches the frontend.**
- Secrets (service role key, Turnstile secret, Meta CAPI token, GA4 API secret, email key) live only in Supabase Edge Function secrets or Netlify build-time secrets that are not exposed to the client; rotated on staff changes.
- Dev and prod are separate projects with separate keys. Production data never copied to dev unmasked.
- CI: secret scan, dependency vulnerability scan, lockfile enforcement, branch protection, required review on `main`.
- Documentation must contain no credentials, tokens or project secrets (the earlier audit documents were checked at the time of writing and contain none).

## 7. Web hardening

HTTPS with HSTS; CSP restricting scripts to self, GTM and required vendors, connections to the Supabase origin and Turnstile; `frame-ancestors 'none'` on admin; `X-Content-Type-Options`; `Referrer-Policy`; `Permissions-Policy` minimal; admin routes `noindex`; cookies `Secure`, `SameSite`; admin pages send no third-party tracking.

## 8. Audit and logging

- `audit.audit_log` captures actor, action, table, record and before/after for: roles, settings, publications, vehicles and prices, bookings and transitions (also in `booking_events`), customers (field-level change markers, not full PII copies), payments, deposits, expenses, ledger postings and reversals, period locks.
- Application logs and Edge Function logs exclude PII; retained per plan limits.
- Alerts (PLAT-010): failed submissions, function errors, repeated auth failures, RLS test failures in CI.

## 9. Backup, recovery and incident response

- Backups per Supabase plan; **point-in-time recovery and retention depend on plan (verify, D-15)**. A restore drill into a scratch project is a launch gate (PLAT-009).
- Recovery objectives (proposed): RPO at most 24 hours, RTO at most one business day.
- Incident runbook: contain (revoke keys, disable function), assess (audit and logs), notify owner, rotate secrets, post-incident review recorded in the decision log. Personal-data breach notification duties need legal confirmation.

## 10. Security acceptance (pre-launch)

SEC-008: OWASP-based checklist covering authentication, access control (matrix test), input validation, SSRF, file upload, rate limiting, security headers, secret exposure scan of the built bundle, dependency audit, backup restore. All high and critical findings resolved or explicitly risk-accepted by the owner in writing.
