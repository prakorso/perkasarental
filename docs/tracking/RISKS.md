# Risk Register

Likelihood and impact: L (low), M (medium), H (high). Ratings are the author's judgement and need owner review. Referenced by the [PRD](../product/PRD.md) (section 26).

| ID | Risk | L | I | Mitigation | Trigger or indicator | Owner |
|---|---|---|---|---|---|---|
| R-01 | **Double booking** from concurrent confirmations | M | H | Database exclusion constraint; transactional functions; 20-session parallel test as a release gate | Any overlapping confirmed bookings in a data check | Tech lead |
| R-02 | **RLS misconfiguration** exposes customer or finance data | M | H | Default deny; no anon grants on base tables; automated matrix tests in CI; pre-launch review | Test harness failure; unexpected anon read | Tech lead |
| R-03 | **Deposits treated as revenue** | M | H | Separate liability accounts; posting tests; reports exclude deposits; accountant review | Revenue exceeds payments received net of liabilities | Finance owner |
| R-04 | **Attribution overclaimed** | H | M | Show attributed coverage; list unattributed revenue; document limitations; no metric without definition | Stakeholders quote revenue-by-source without coverage | Marketing owner |
| R-05 | **Stack choice fails** (edge snapshot cannot meet performance or SEO) | M | M | Spike S-1 in Phase 1; Next.js fallback documented | S-1 misses budgets | Tech lead |
| R-06 | **Scope size** (about 264 to 387 development days to launch) leads to delay or cuts to quality | H | H | Phase gates; staged launch (D-23); P0 and P1 discipline; parallelization of Phases 4 and 5 only with a second developer | Phase running over its upper estimate | Product owner |
| R-07 | **Undecided policies** (rental period, hold, refund, payments) block or reverse work | H | M | Rule-driven configuration; recommended defaults; decisions requested before the phase that needs them | Decisions unanswered at phase start | Product owner |
| R-08 | **Perkasa OS admin unseen**, so visual reference is wrong | H | M | Request screenshots (D-19); keep UI kit token-driven | Review feedback on admin look | Product owner |
| R-09 | **Personal-data compliance** gaps (consent, retention, breach duty) | M | H | Data minimisation; no identity documents by default; legal review before launch; retention jobs | Launch without review | Owner |
| R-10 | **Public spam or abuse** of booking and tracking endpoints | H | M | Turnstile, throttling, idempotency, validation; QA panel | Spike in requests without conversions | Tech lead |
| R-11 | **Plan limits** (idle pause, backups, MFA, scheduled jobs) not suited to production | M | H | Verify plan features (D-15) before Phase 1; paid production plan; restore drill | Feature missing on chosen plan | Owner |
| R-12 | **Payments recorded outside the system before Finance ships** (staged launch) cause backfill errors | M | M | Clear cut-over date; backfill script with reconciliation tests; or single launch | Payments recorded in chats only | Finance owner |
| R-13 | **Image handling** (large files, hotlink SSRF) degrades performance or security | M | M | Client-side resize, size caps, SSRF-safe import, in-use protection | Large page weight; blocked imports | Tech lead |
| R-14 | **Tracking blocked or inconsistent** (consent denial, ad blockers, in-app browsers) | H | M | First-party store, server-side conversions (P1), documented differences from GA4 | Large GA4 versus first-party gap | Marketing owner |
| R-15 | **Single-developer bus factor and AI-agent drift** | M | M | Documentation-first; traceability matrix; CI gates; ADRs; small PRs | Requirements restated or contradicted in code or docs | Tech lead |
| R-16 | **Cross-business contamination** (shared keys, tables, accounts) | L | H | Separate projects and credentials; isolation CI check; no shared admin sessions | CI isolation check fails | Tech lead |
| R-17 | **Existing repositories exposed** (observation): `perkasarental` is public; the finance repo's GitHub Pages workflow uploads the repository root | M | M | D-22: make Garasi repo private; owner verifies Pages status on the finance repo | Public access to internal SQL or documents | Owner |
| R-18 | **Legacy finance security debt** in the trading finance system (hard-coded credential in a function body, password table) could be copied by habit | L | H | Garasi uses Supabase Auth only; no password tables; secret scan in CI | Any custom credential store appears | Tech lead |
| R-19 | **Hold abuse or neglect** reduces availability | M | L | Holds staff-only, capped, auto-expire, dashboard of expiring holds | Many near-expiry holds | Operations |
| R-20 | **Time zone and day-rule errors** miscount rental days | M | M | Time ranges in UTC with WIB display; golden tests for both day rules | Disputed day counts | Tech lead |
