# Scope and Requirements Register

> **Authoritative definition of every functional and non-functional requirement.** The [PRD](PRD.md) is the single source of truth for product intent, rules and workflows; this register is its itemized catalogue. Other documents link here and must not restate requirements. Generated from one data source together with the [traceability matrix](../tracking/REQUIREMENT_TRACEABILITY.md) so IDs, phases and priorities stay consistent.

## Priority framework

| Priority | Meaning | Count |
|---|---|---|
| P0 | Required for launch | 95 |
| P1 | Important for initial product completeness | 37 |
| P2 | Useful enhancement | 12 |
| P3 | Future consideration | 4 |

Total requirements: **148**. A "phase" is the roadmap phase in which the requirement is delivered ([roadmap](../roadmap/DEVELOPMENT_ROADMAP.md)). "Dependencies" may name other requirements or open decisions ([D-xx](../tracking/OPEN_QUESTIONS.md)).

## Requirement ID scheme

`AUTH` authentication and authorization, `PLAT` platform, `WEB` website and CMS, `RENT` rental operations (including pricing), `FIN` finance, `MKT` marketing analytics, `DASH` integrated dashboard, `INT` integrations, `NFR` non-functional, `SEC` security. Numbers are never reused.

## Scope boundaries inherited from product decisions

- Garasi Perkasa is a separate application, repository, Netlify site and Supabase project from Perkasa Motors Trading; separate admin authentication is accepted for MVP.
- Each physical vehicle is an individual record. A booking request never blocks availability. Holds and confirmed bookings do.
- Not built in this product: marketplace, customer accounts, payment gateway, full AI chatbot, mobile app, shared finance with Perkasa Motors.

## Authentication and authorization (AUTH)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **AUTH-001** | Admin sign-in with email + password via Supabase Auth. Public sign-up is disabled; users are invite-only. | The admin surface must not be self-registerable, and there are no customer accounts. | P0 | PLAT-004 | Unauthenticated requests reach no admin data; the sign-up endpoint is rejected; an invited user can set a password and sign in. | 1 |
| **AUTH-002** | Role model stored server-side in staff_members linked to auth.users. Proposed roles: owner, manager, operations, finance, marketing (final structure = D-01). | Least privilege across four modules. | P0 | AUTH-001 | The permission matrix in SECURITY_ARCHITECTURE is enforced; every role change is audited. | 1 |
| **AUTH-003** | Authorization is enforced in the database (RLS + permission functions), never by UI alone. | Admin JavaScript is publicly downloadable; only the database can be trusted. | P0 | AUTH-002 | For every table, role and operation the matrix test passes; anon and non-staff users can read or write nothing non-public. | 1 |
| **AUTH-004** | Password reset, session expiry and sign-out revoke the refresh token. | Account hygiene. | P0 | AUTH-001 | Reset email works; an expired session is redirected to login; sign-out invalidates the session. | 1 |
| **AUTH-005** | TOTP multi-factor authentication required for owner and finance roles. | Financial data and owner powers deserve a second factor. | P1 | AUTH-001 | With MFA enforced, owner/finance cannot reach admin data at AAL1; recovery procedure documented. Plan availability to be verified (D-15). | 1 |
| **AUTH-006** | Staff management UI (owner only): invite, change role, deactivate. | The owner can operate access without a developer. | P0 | AUTH-002 | A deactivated user loses access within one token lifetime; nobody can elevate their own role. | 1 |
| **AUTH-007** | Last-owner protection: at least one active owner must always exist. | Prevents lock-out. | P1 | AUTH-006 | Deactivating or demoting the last owner is rejected server-side. | 1 |

## Platform (PLAT)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **PLAT-001** | Append-only audit log (actor, action, entity, before/after with PII minimised) on all sensitive tables. | Principle 9: important changes need an audit trail. | P0 | AUTH-002 | Changes to audited tables create rows; no role, including owner, can update or delete audit rows (tested). | 1 |
| **PLAT-002** | Admin shell: sidebar navigation, business selector (link-out), top bar, responsive layout, following the Perkasa OS pattern once references are supplied (D-19). | Visual and UX consistency across the ecosystem. | P0 | AUTH-001 | Navigation per the information architecture renders only the items a role may use; the selector lists configured businesses; mobile collapses. | 1 |
| **PLAT-003** | Business settings: profile, timezone (default Asia/Jakarta), currency IDR, WhatsApp number, hold and booking defaults. | Configuration without code changes. | P0 | AUTH-002 | Changes apply without deployment and are audited. | 1 |
| **PLAT-004** | Dedicated repository, Netlify site and Supabase projects (dev and prod) with CI (typecheck, lint, tests, build) and preview deploys. | Isolation and repeatable delivery. | P0 | D-02 | PRs get preview deploys; production deploys only from main; CI blocks on failure. | 1 |
| **PLAT-005** | Schema changes only through versioned SQL migrations; seed data kept separate. | Prevents drift; supports rebuild. | P0 | PLAT-004 | A fresh database is rebuilt from migrations in CI and passes the test suite. | 1 |
| **PLAT-006** | Domain events outbox written transactionally with state changes (booking.*, payment.*, ...). | Decouples integrations; prepares the future agent and consolidation layer. | P2 | PLAT-001 | Events appear exactly once per state change; consumers are idempotent. | 6 |
| **PLAT-007** | In-app notifications: new request, expiring hold, overdue return, unverified payment. | Operational responsiveness without paid channels. | P1 | RENT-014 | Badge counts equal filtered list totals; no PII in notification text. | 6 |
| **PLAT-008** | CSV export of bookings, customers and ledger according to permission. | Owner data portability. | P1 | AUTH-003 | Export respects role; every export is audited. | 6 |
| **PLAT-009** | Backup and restore runbook with a tested restore drill. | Business continuity. | P0 | PLAT-004 | A restore into a scratch project succeeds; RPO and RTO are documented. | 7 |
| **PLAT-010** | Observability: error tracking, Edge Function logs, uptime check, alert on failed booking submissions. | The owner can operate without a developer present. | P1 | PLAT-004 | A forced failure produces an alert within 10 minutes. | 7 |

## Website management and CMS (WEB)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **WEB-001** | Section type registry in code: each type has id, content schema, renderer, editor form, defaults and schema version. | Developers add section types without redesigning the system. | P0 | PLAT-004 | A new type needs only a registry entry plus a component; invalid content is rejected by its schema. | 2 |
| **WEB-002** | Section management on a page: add, edit, delete (soft), duplicate, reorder by drag, show or hide. | Owner control without a developer. | P0 | WEB-001, AUTH-003 | Each operation persists across reload; deletion asks for confirmation and is recoverable for 30 days. | 2 |
| **WEB-003** | Hero section: headline, subtitle, description, CTA label and target (WhatsApp, booking form, anchor), background image. | Core conversion block. | P0 | WEB-001, WEB-005 | Hero renders from content; CTA types validated; renders correctly on mobile. | 2 |
| **WEB-004** | Shared content fields (headline, subtitle, body, CTA) with length limits and validation on all section types. | Consistent, safe content. | P0 | WEB-001 | Limits enforced client and server; overflow visible in preview. | 2 |
| **WEB-005** | Drag-and-drop image upload with type and size validation, client-side resize to WebP, progress and error states, alt text prompt. | Owner-friendly media handling. | P0 | PLAT-004 | JPG, PNG and WebP within limits are accepted; other types rejected; output within target size. | 2 |
| **WEB-006** | Image URL input with preview and validation; the server imports the image into own storage (SSRF-safe). | Convenience without hotlink breakage or SSRF risk. | P1 | WEB-005 | Non-image, oversized, redirecting-to-private-IP or non-HTTPS URLs rejected; valid URL imported and previewed. | 2 |
| **WEB-007** | Vehicle catalog section bound live to fleet data (published vehicles, category filter, cards). | A single source of truth for vehicles. | P0 | RENT-001, RENT-002 | Unpublishing a vehicle removes it from the public site after publish refresh; no vehicle data is copied into CMS content. | 3 |
| **WEB-008** | Vehicle detail modal: gallery, specs, enabled services with prices, availability hint, CTA; deep link; accessible. | Core product requirement. | P0 | WEB-007, RENT-008 | Opens by click and by URL hash; price equals the quote engine; keyboard and screen-reader accessible. | 3 |
| **WEB-009** | Promotion management: title, description, image, start and end, vehicle scope, CTA. Display only; price effects are RENT-031. | Marketing control over campaigns. | P1 | WEB-001 | Scheduled promotions appear at start and hide at end automatically. | 2 |
| **WEB-010** | Draft preview (desktop and mobile) rendered with the same components as the public site. | Safe editing. | P0 | WEB-002 | Preview shows draft changes; the public site is unaffected; preview requires authentication. | 2 |
| **WEB-011** | Publish and unpublish with immutable version snapshots and rollback. | Redeploy-free publishing with safety. | P0 | WEB-010 | A publish is visible publicly within 60 seconds without a frontend deployment; rollback restores the previous version; history shows who and when. | 2 |
| **WEB-012** | SEO metadata per page: title, description, canonical, Open Graph, robots flag; JSON-LD LocalBusiness. Present in server-delivered HTML. | Organic traffic and WhatsApp/social previews. | P0 | WEB-011, WEB-016 | Raw HTML without JavaScript contains the published title, description and OG tags; validators pass. | 2 |
| **WEB-013** | Contact and WhatsApp configuration: number, message template with variables (vehicle, dates, lead code), address, hours, social links. | The primary conversion channel. | P0 | PLAT-003 | Changing the number updates every CTA after publish; links are well-formed. | 2 |
| **WEB-014** | Public site performance and responsiveness budgets (mobile-first; LCP, CLS, JS size targets confirmed in spike S-1). | Paid-traffic conversion and ad quality. | P0 | WEB-016 | Lighthouse mobile run meets the agreed budgets on the reference profile. | 2 |
| **WEB-016** | First paint without spinner: the published snapshot is delivered with the HTML (edge injection). | Performance and SEO without a heavy SSR runtime. | P0 | PLAT-004 | Spike S-1 passes: HTML contains hero content and meta tags; fallback ADR written if it fails. | 1 |
| **WEB-017** | Media library: browse, search, reuse, alt text, delete with in-use protection. | Prevent orphan uploads and broken pages. | P1 | WEB-005 | Deleting an in-use asset is blocked or warns with usage list. | 2 |
| **WEB-018** | Safe content rendering: no raw HTML, restricted rich-text subset, URL scheme allowlist. | XSS prevention. | P0 | WEB-001 | Malicious payload tests render inert. | 2 |
| **WEB-019** | Unpublished-changes indicator and discard draft. | Owner clarity. | P1 | WEB-010 | The indicator is accurate; discard restores the live version. | 2 |
| **WEB-020** | robots.txt, sitemap.xml, 404 page and favicon managed; previews are noindex. | SEO hygiene. | P1 | WEB-012 | Files served; production indexable; previews noindex. | 2 |
| **WEB-021** | MVP section types: hero, vehicle catalog, promotions, benefits, how-it-works, FAQ, contact and location, CTA band, rich text, footer (testimonials P1). | Landing page coverage. | P0 | WEB-001 | Each type has editor, preview and public renderer with tests. | 2 |
| **WEB-022** | Multiple pages or campaign variants. | Campaign testing. | P2 | WEB-011 | Variant slugs resolve; analytics distinguish variants. | 8 |

## Rental operations (RENT)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **RENT-001** | One record per physical vehicle: plate and VIN (internal), brand, model, year, color, category, seats, transmission, fuel, features, description, ownership type, odometer. | Product decision 6. | P0 | AUTH-003 | Plate unique; two identical models are two records; internal fields never reach public APIs. | 3 |
| **RENT-002** | Vehicle status (draft, active, maintenance, retired) and a separate published flag. | Controls visibility and bookability. | P0 | RENT-001 | Non-active or unpublished vehicles cannot be booked; status changes audited. | 3 |
| **RENT-003** | Vehicle images: upload, reorder, cover, alt text; thumbnail and full size; max 10. | Catalog quality. | P0 | WEB-005 | Order persists; cover appears in grid. | 3 |
| **RENT-004** | Service type configuration (self_drive and with_driver seeded, extensible): name, description, active flag. | Owner flexibility. | P0 | PLAT-003 | A new service type can be added in admin without a deployment. | 3 |
| **RENT-005** | Per-vehicle service enablement: self-drive on or off, with-driver on or off, with-driver-only vehicles. | Stated requirement. | P0 | RENT-004 | Publishing is blocked if no service is enabled; disabled services never appear publicly. | 3 |
| **RENT-006** | Base price per vehicle and service in IDR per day, effective-dated with history. | No prices in frontend code. | P0 | RENT-005 | Changing a price affects new quotes only; history is queryable. | 3 |
| **RENT-007** | Duration-based pricing tiers per vehicle and service. | Stated requirement. | P0 | RENT-006 | Boundary tests pass; overlapping or gapped tiers are rejected. | 3 |
| **RENT-008** | Server-side quote engine returning an itemized breakdown (base, tier, driver, delivery, overtime placeholder, discounts, total, deposit). | Consistent prices; the client is never trusted. | P0 | RENT-007, RENT-023 | Same inputs give the same breakdown in modal, form and admin; golden-file tests pass. | 3 |
| **RENT-009** | Price snapshot stored on every booking; staff may override a total with a recorded reason. | Later price edits must not change existing bookings. | P0 | RENT-008 | After a price edit, existing booking totals are unchanged; overrides are audited. | 3 |
| **RENT-010** | Availability engine: busy ranges per vehicle from blocks applying buffer and day rule. | Core of the booking system. | P0 | RENT-018 | The public function returns date ranges only and matches the blocks ledger. | 3 |
| **RENT-011** | Admin availability calendar: per-vehicle timeline and fleet overview; holds, confirmed, active, maintenance shown; pending requests shown distinctly as non-blocking. | Operations visibility. | P0 | RENT-010 | Each block kind has a visual style; click-through opens the booking. | 3 |
| **RENT-012** | Maintenance and owner-use blocks: schedule, edit, complete, cost reference. | Prevents booking cars in service. | P0 | RENT-018 | Creating a block that overlaps a confirmed booking is rejected or requires explicit resolution; audited. | 3 |
| **RENT-013** | Public booking request form (vehicle, service, dates and times, locations, name, WhatsApp number, notes, consent). Creates a request only; never locks dates. Anti-spam, idempotent, returns reference and WhatsApp handoff. | Conversion; decision 7. | P0 | RENT-008, MKT-006, SEC-004 | A request is stored with quote snapshot and attribution; a double submit creates one request; no block row is created. | 3 |
| **RENT-014** | Booking lifecycle state machine enforced server-side with audited transitions. | Explicit status mechanism. | P0 | RENT-013 | Illegal transitions rejected; the transition table has full test coverage. | 3 |
| **RENT-015** | Temporary hold: staff-placed, with expiry, extend (capped), release; blocks overlapping dates until expiry; automatic expiry. | Decision 8. | P0 | RENT-014, RENT-018 | Expiry releases via sweep within 5 minutes and immediately on any conflicting attempt. | 3 |
| **RENT-016** | Booking confirmation converts request or hold into a confirmed block atomically and fails on overlap. | Prevents double booking. | P0 | RENT-015 | Concurrency test: N parallel confirmations of overlapping dates yield exactly one success. | 3 |
| **RENT-017** | Cancellation by staff with reason, releasing the block and invoking the refund policy (D-06). | Policy enforcement. | P0 | RENT-016, FIN-007 | Block released; refund or forfeit computed per configuration; audited. | 4 |
| **RENT-018** | Overlap prevention enforced by a database exclusion constraint on unreleased blocks per vehicle. | Principle 6: concurrency protection. | P0 | PLAT-005 | A direct SQL insert of an overlapping block fails; parallel-session test passes. | 3 |
| **RENT-019** | Customer records: name, phone (normalized, unique), email, notes, booking history; deduplicated by phone. | Repeat-customer handling. | P0 | AUTH-003 | A repeat customer reuses one record; PII access limited by role. | 3 |
| **RENT-020** | Handover record: time, odometer, fuel, condition checklist, photos (private storage), notes, staff. Moves booking to active. | Operational evidence. | P0 | RENT-016, SEC-003 | Handover is impossible unless the booking is confirmed and the deposit rule (D-06) is satisfied; photos are private. | 3 |
| **RENT-021** | Return record: time, odometer, fuel, damage notes and photos, extra charges, deposit settlement proposal. Moves booking to returned. | Closes the loop. | P0 | RENT-020 | Late return suggests overtime per configuration; damage charges stored as line items. | 3 |
| **RENT-022** | Operations overview: today's pickups and returns, pending requests, expiring holds, overdue returns, fleet status counts. | Daily operating view. | P0 | RENT-014 | Each tile links to a filtered list and its count equals the list total. | 3 |
| **RENT-023** | Rental rules configuration: day rule (calendar day or 24-hour block), min and max duration, advance window, buffer between rentals, operating hours. | D-04 is open and must be changeable without a migration. | P0 | PLAT-003 | Changing a rule affects only future quotes and bookings; behaviour is tested for both day rules. | 3 |
| **RENT-024** | Booking administration: list, filters, search, detail, timeline, internal notes, assigned staff. | Daily workflow. | P0 | RENT-014 | Filters by status, date range and vehicle work; detail shows quote snapshot, customer and events. | 3 |
| **RENT-025** | Lead intake and conversion: WhatsApp-click and form leads with source and lead code; staff convert a lead to a booking or create a booking manually. | Many bookings begin in WhatsApp. | P0 | MKT-007 | A booking created from a lead keeps attribution; lead code is searchable. | 3 |
| **RENT-026** | Expense references: expenses link to vehicle, booking and maintenance record; maintenance links to its expense. | Traceability requirement. | P0 | FIN-008, RENT-012 | From a maintenance record one navigates to its expense and back. | 4 |
| **RENT-027** | Delivery or pickup charge: flat or per-zone fee added as a quote line item. | Stated pricing consideration. | P1 | RENT-008 | The fee appears in the quote and posts to its own revenue account. | 3 |
| **RENT-028** | Overtime fee rule applied at return (hourly or fractional day) with staff adjustment and reason. | Stated pricing consideration. | P1 | RENT-021 | Computation matches configuration; adjustments audited. | 3 |
| **RENT-029** | Weekday and weekend pricing. | Future pricing flexibility. | P2 | RENT-008 | Quote reflects weekday and weekend rates for mixed ranges. | 8 |
| **RENT-030** | Special-date and peak-season pricing. | Future pricing flexibility. | P2 | RENT-008 | Date-range multipliers or overrides apply in the quote. | 8 |
| **RENT-031** | Promo codes and discount rules in the quote. | Marketing flexibility. | P2 | RENT-008, WEB-009 | Valid code reduces total with a visible line item; limits enforced. | 8 |
| **RENT-032** | Partner or consignment vehicle ownership with revenue share. | D-09 open. | P3 | RENT-001 | Defined after D-09. | 8 |
| **RENT-033** | Customer identity document capture and retention workflow. | D-10 open; default is not to collect online. | P2 | SEC-003, RENT-019 | Private bucket, signed URLs, role-limited access, retention job. | 8 |
| **RENT-034** | Reschedule or modify a booking: re-quote and re-check availability atomically. | Real operations change plans. | P1 | RENT-016 | Modification either fully succeeds or leaves the original block unchanged. | 3 |
| **RENT-035** | Driver entity and assignment to with-driver bookings, with conflict warning. | Operational completeness for driver service. | P2 | RENT-016 | A driver cannot be double-assigned without an explicit override. | 8 |

## Finance OS (FIN)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **FIN-001** | Chart of accounts seeded for a rental business; system accounts locked, others editable by finance or owner. | Foundation for every report. | P0 | PLAT-005 | The seed matches DATA_ARCHITECTURE section 6; system accounts cannot be deleted. | 4 |
| **FIN-002** | Immutable double-entry ledger: balanced journal entries; posted entries cannot be updated or deleted; corrections by reversal. | Auditability. | P0 | FIN-001 | Unbalanced entries rejected; update and delete denied to every role including owner (tested). | 4 |
| **FIN-003** | Posting rules map business events to journal entries carrying source, booking and vehicle references; idempotent. | Every transaction traceable to booking, vehicle and activity. | P0 | FIN-002 | Each event type in the mapping table has a rule and test; re-posting creates no duplicate. | 4 |
| **FIN-004** | Rental revenue is posted according to the approved recognition basis (D-18; default: at return, from prepayments or receivable); never from deposits. | Correct profit measurement. | P0 | FIN-003 | A completed booking produces revenue lines by type; deposits are absent from revenue. | 4 |
| **FIN-005** | Separate revenue accounts: rental, driver fee, overtime, delivery, damage and other recoveries. | Stated requirement. | P0 | FIN-001 | P&L shows each line separately. | 4 |
| **FIN-006** | Customer deposit as liability: receipt, hold, refund, partial deduction, forfeit; revenue only by explicit conversion with reason. | Stated requirement. | P0 | FIN-003 | A deposit receipt changes liability only; trial balance proves it; reports exclude deposits from revenue. | 4 |
| **FIN-007** | Deposit settlement workflow tied to the return record. | Closes the deposit lifecycle. | P0 | FIN-006, RENT-021 | A returned booking presents a settlement form; posting matches the entered amounts. | 4 |
| **FIN-008** | Expense management: categories, payee, amount, date, paid or on credit, receipt attachment, links to vehicle, booking and maintenance. | Stated requirement. | P0 | FIN-003 | An expense posts balanced entries; attachments private; links resolvable. | 4 |
| **FIN-009** | Maintenance and repair expense category feeding vehicle operating cost. | Stated requirement. | P0 | FIN-008 | Maintenance expenses appear in the vehicle cost report. | 4 |
| **FIN-010** | Capital expenditure and vehicle acquisition records (cost, funding source, in-service date), excluded from operating expenses. | Stated requirement. | P0 | FIN-003 | Capex does not reduce operating profit; the vehicle asset appears on the balance sheet account. | 4 |
| **FIN-011** | Cash and bank accounts with opening balances and transfers; balances derived from the ledger. | Stated requirement. | P0 | FIN-002 | Balance equals the sum of ledger lines; transfers net to zero. | 4 |
| **FIN-012** | Payment recording against bookings: method, amount, date, account, proof attachment, verification status and verifier. | Payment verification foundation (D-07). | P0 | FIN-003, RENT-016 | An unverified payment does not post to cash; verification posts it; rejection is audited. | 4 |
| **FIN-013** | Accounts payable: bills with due dates, partial payments, aging. | Stated requirement. | P1 | FIN-008 | The aging report matches open payables. | 4 |
| **FIN-014** | Finance dashboard: cash and bank balances, revenue, expenses, profit, deposit liability, payables due, trend. | Stated requirement. | P0 | FIN-015 | Every tile derives from ledger queries and shows its definition. | 4 |
| **FIN-015** | Profit and loss by period with drill-down to transactions. | Stated requirement. | P0 | FIN-003 | P&L totals reconcile to the trial balance; drill-down lists source documents. | 4 |
| **FIN-016** | Cash flow report derived from cash and bank account movements categorized by activity. | Stated requirement. | P0 | FIN-011 | Opening plus net movement equals closing balance for any period. | 4 |
| **FIN-017** | Vehicle profitability: revenue minus direct costs per vehicle and period. | Stated requirement. | P0 | FIN-003 | Per-vehicle figures sum to company totals for vehicle-tagged lines. | 4 |
| **FIN-018** | Vehicle operating cost report (maintenance, fuel, insurance, tax, cleaning) per vehicle and per rental day. | Stated requirement. | P1 | FIN-009 | Matches the underlying expenses; per-day cost uses the utilization definition. | 4 |
| **FIN-019** | Vehicle utilization per the metrics dictionary. | Stated requirement. | P1 | RENT-010 | Calculation matches the dictionary on a seeded test dataset. | 4 |
| **FIN-020** | Transaction history with filters and drill-down to the source (booking, vehicle, expense). | Stated requirement. | P0 | FIN-003 | Every ledger line links to its source document. | 4 |
| **FIN-021** | Finance audit trail view (who posted, verified, reversed). | Stated requirement. | P0 | PLAT-001 | Audit entries visible to owner and finance only. | 4 |
| **FIN-022** | Report export to CSV and PDF. | Accountant and owner handover. | P1 | FIN-015 | Exported totals equal on-screen totals. | 4 |
| **FIN-023** | Bank reconciliation by manual matching of statement lines to ledger lines. | Reconciliation phase deliverable. | P1 | FIN-011 | Reconciled balance matches the statement; unmatched items listed. | 4 |
| **FIN-024** | Period close and lock. | Prevents back-dated edits. | P1 | FIN-002 | Posting into a locked period is rejected; unlocking is owner-only and audited. | 4 |
| **FIN-025** | Private storage for receipts, payment proofs and invoices. | Financial documents are sensitive. | P0 | SEC-003 | Files reachable only by signed URL to authorized roles. | 4 |
| **FIN-026** | Isolation guard: no shared tables, foreign keys, credentials or service keys with Perkasa Motors; automated check. | Principle 2 and 3. | P0 | PLAT-004 | A CI check fails if any configuration references the other project or a cross-project connection. | 4 |
| **FIN-027** | Vehicle depreciation. | Better profit measurement. | P2 | FIN-010 | Monthly depreciation journal posts per policy. | 8 |
| **FIN-028** | Tax treatment (VAT, income tax) per accountant guidance. | Verification with a qualified accountant needed. | P3 | D-18 | Defined after D-18. | 8 |
| **FIN-029** | Vehicle ROI and payback against acquisition cost. | Fleet investment decisions. | P1 | FIN-017, FIN-010 | ROI equals cumulative profit over acquisition cost on seeded data. | 4 |

## Marketing analytics (MKT)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **MKT-001** | GTM container and GA4 on the public site only, loaded after consent; IDs set in settings. | Standard measurement stack. | P0 | MKT-006, D-14 | GA4 DebugView shows events with consent granted and none when denied. | 2 |
| **MKT-002** | Meta Pixel on the public site with standard events and event_id for deduplication. | Meta Ads measurement. | P0 | MKT-006, D-14 | Meta Pixel Helper shows events; event_ids present. | 2 |
| **MKT-003** | Capture UTM parameters and click IDs (gclid, gbraid, wbraid, fbclid) with first-touch and last-touch persistence. | Campaign tracking. | P0 | MKT-006 | A visit with UTMs is stored on the session and copied onto the lead and booking. | 2 |
| **MKT-004** | First-party event collector (Edge Function) storing sessions and events for the in-app dashboard. | The dashboard must not depend on GA4 API quotas or access. | P0 | MKT-006, SEC-004 | Events persist; collector rate-limited; bots filtered. | 5 |
| **MKT-005** | Event taxonomy implemented exactly as PRD section 19, versioned and schema-validated. | Data quality. | P0 | MKT-004 | Unknown event names or properties are rejected; the validator test passes. | 2 |
| **MKT-006** | Consent banner gating analytics and marketing storage; defaults to denied until choice (policy D-14 and legal check). | Privacy compliance. | P0 | PLAT-003 | No analytics cookie or request before consent; choice persisted and revocable. | 2 |
| **MKT-007** | Lead entity with unique lead code; WhatsApp click creates a lead and prefills the message with the code. | Links WhatsApp conversations to attribution. | P0 | MKT-003, SEC-004 | A click creates exactly one lead per click event; the code appears in the opened message. | 3 |
| **MKT-008** | Attribution snapshot (first, last touch, campaign, session) persisted on leads and bookings. | Source traceable through the funnel. | P0 | MKT-003, MKT-007 | Snapshot fields present and immutable after creation. | 3 |
| **MKT-009** | Server-side conversions to Meta Conversions API and GA4 Measurement Protocol with deduplication; consent-aware. | Resilience to blockers; offline conversion signals. | P1 | MKT-008, D-14 | Duplicate-free events visible in each platform's diagnostics. | 5 |
| **MKT-010** | Marketing dashboard: visitors, sessions, leads, confirmed bookings, conversion rate, by channel, each with visible definition. | Stated requirement. | P0 | MKT-004, MKT-011 | Tile values equal SQL checks on a seeded dataset. | 5 |
| **MKT-011** | Channel classification rules (Google Organic, Google Ads, Meta Ads, Direct, Referral, Social, Other) editable in settings. | Stated requirement. | P0 | MKT-003 | Test matrix of UTMs, click IDs and referrers maps to the expected channel. | 5 |
| **MKT-012** | Manual ad spend entry by channel, campaign and day. | Cost metrics need spend data. | P1 | MKT-011 | Spend validates and appears in reports. | 5 |
| **MKT-013** | Cost per lead and cost per booking, shown only when spend exists for the period. | Do not display undefined metrics. | P1 | MKT-012 | A metric without spend shows a not-available state, never zero. | 5 |
| **MKT-014** | Revenue by acquisition source with an attributed-coverage percentage shown beside it. | No unreliable attribution claims. | P1 | MKT-008, FIN-004 | Unattributed revenue is listed explicitly. | 5 |
| **MKT-015** | Landing page and campaign performance tables. | Stated requirement. | P1 | MKT-010 | Rows reconcile to channel totals. | 5 |
| **MKT-016** | Bot and internal-traffic filtering; staff devices excluded. | Data quality. | P1 | MKT-004 | Seeded bot and staff traffic excluded from tiles. | 5 |
| **MKT-017** | Retention: raw events kept 90 days (assumption), daily aggregates retained; IP never stored raw. | Privacy by design. | P1 | MKT-004 | A scheduled job purges expired raw events. | 5 |
| **MKT-018** | Tracking QA panel: recent events, validation errors, consent states. | Faster verification during campaigns. | P1 | MKT-005 | A developer can verify the plan without external tools. | 5 |
| **MKT-019** | Import of ad spend from Google Ads and Meta APIs. | Automation. | P2 | MKT-012 | Daily spend matches platform for a test account. | 8 |
| **MKT-020** | Device class and coarse location breakdown from edge headers, without raw IP storage. | Stated requirement where available. | P1 | MKT-004 | Breakdown tiles show unknown for missing values. | 5 |
| **MKT-021** | Search Console organic query integration. | Organic insight. | P2 | MKT-001 | Query data visible per landing page. | 8 |

## Integrated dashboard (DASH)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **DASH-001** | Integrated dashboard with the tiles in PRD section 12.6, each linking to its definition and drill-down. | Stated requirement. | P0 | DASH-002 | All tiles load from documented views; none shows a metric without a dictionary entry. | 6 |
| **DASH-002** | Metrics dictionary implemented as named database views; tiles read only from them. | A metric must have a clear source. | P0 | FIN-015, MKT-010, RENT-010 | Dictionary and views match; a test fails when a tile references an unregistered metric. | 6 |
| **DASH-003** | Funnel view: visitor to vehicle view to inquiry to confirmed to paid, with coverage disclaimers. | Stated flow. | P1 | DASH-002 | Funnel counts reconcile to tile counts; limitations text visible. | 6 |
| **DASH-004** | Consistent date range and timezone handling across modules. | Avoid conflicting numbers. | P0 | PLAT-003 | The same period shows the same totals in every module. | 6 |

## Integrations (INT)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **INT-001** | WhatsApp message templates generated in admin (click-to-chat), no provider required. | Pragmatic baseline before automation (D-11). | P1 | WEB-013 | Templates fill variables; the link opens a pre-filled chat. | 6 |
| **INT-002** | WhatsApp Business API automation (provider TBD). | D-11 open. | P2 | INT-001 | Defined after D-11. | 8 |
| **INT-003** | Staff email notification for new requests via Edge Function and email provider. | Responsiveness. | P1 | RENT-013 | A request triggers one email with no sensitive payload. | 6 |
| **INT-004** | Google Calendar integration (read-only ICS feed first). | D-12 priority open. | P2 | RENT-010 | Calendar shows confirmed and active bookings. | 8 |
| **INT-005** | Consolidated reporting API: read-only signed aggregates without PII. | Future Perkasa OS reporting without sharing tables. | P3 | DASH-002 | Defined after D-17. | 8 |
| **INT-006** | SSO or unified business selector with Perkasa OS. | D-16 open. | P3 | PLAT-002 | Defined after D-16. | 8 |
| **INT-007** | Payment verification workflow: queue, verify or reject, notify. | Phase 6 deliverable. | P1 | FIN-012 | Verified payments post to cash and move bookings per policy. | 6 |

## Non-functional (NFR)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **NFR-001** | Public site performance budgets (mobile LCP, CLS, JS size) set in spike S-1 and enforced in CI. | Conversion. | P0 | WEB-016 | CI performance check passes budgets. | 7 |
| **NFR-002** | Public site meets WCAG 2.1 AA for core flows (modal, form, navigation). | Inclusive and legal robustness. | P1 | WEB-008 | Automated and manual keyboard checks pass. | 7 |
| **NFR-003** | Support the latest two versions of Chrome, Safari, Firefox, Edge and Samsung Internet; Android WebView for in-app browsers. | Ad traffic comes from in-app browsers. | P0 | WEB-021 | Smoke test passes on the matrix. | 7 |
| **NFR-004** | Admin is usable on tablet and phone for operations screens (bookings, calendar, handover). | Staff work in the field. | P1 | PLAT-002 | Handover and return forms complete on a 390 px wide screen. | 7 |
| **NFR-005** | Indonesian UI, IDR currency, WIB display, with locale-safe date handling. | Market fit. | P0 | PLAT-003 | No timezone shifts in stored versus displayed dates. | 3 |
| **NFR-006** | Backups with RPO of at most 24 hours; restore tested. | Data safety. | P0 | PLAT-009 | Restore drill meets the stated RPO and RTO. | 7 |

## Security (SEC)

| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |
|---|---|---|---|---|---|---|
| **SEC-001** | Automated RLS and privilege test suite is a CI and release gate. | Principle 8. | P0 | AUTH-003 | Suite covers every table, view, function and storage policy; CI fails on any exposure. | 1 |
| **SEC-002** | Secrets management: no secrets in repo or frontend; the service role key only inside Edge Functions; secret scanning in CI. | Stop credential leaks. | P0 | PLAT-004 | A planted test secret fails CI. | 1 |
| **SEC-003** | Private storage buckets with signed URLs and access logging for handover photos, receipts and any identity documents. | Principle 7. | P0 | AUTH-003 | Direct object URLs return 403; signed URLs expire. | 3 |
| **SEC-004** | Rate limiting and anti-abuse on public endpoints (Turnstile, throttling, honeypot). | Public write paths attract spam. | P0 | PLAT-004 | Scripted abuse test is throttled; legitimate submission passes. | 3 |
| **SEC-005** | Security headers and CSP including HSTS and frame-ancestors. | Baseline hardening. | P0 | PLAT-004 | Header scan passes; CSP does not block required integrations. | 1 |
| **SEC-006** | PII minimisation, retention schedule and deletion or anonymisation process. | Privacy obligations (legal review needed). | P1 | RENT-019 | A deletion request can be fulfilled with a documented procedure. | 7 |
| **SEC-007** | Dependency and vulnerability scanning in CI. | Supply-chain hygiene. | P1 | PLAT-004 | CI reports and blocks on high severity. | 1 |
| **SEC-008** | Pre-launch security review against an OWASP-based checklist. | Principle 8. | P0 | SEC-001 | All findings rated high or critical are resolved or risk-accepted by the owner. | 7 |
