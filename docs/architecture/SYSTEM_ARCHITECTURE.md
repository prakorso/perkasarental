# System Architecture

Part of the [PRD](../product/PRD.md) (section 22). Status: **proposed, pending owner approval**. Where this file and the PRD disagree, the PRD wins. Data detail: [DATA_ARCHITECTURE](DATA_ARCHITECTURE.md); security: [SECURITY_ARCHITECTURE](SECURITY_ARCHITECTURE.md); integrations: [INTEGRATION_ARCHITECTURE](INTEGRATION_ARCHITECTURE.md).

## 1. Context and principles

Garasi Perkasa OS is a separate application: **own repository, own Netlify site, own Supabase project(s)**. Ten architectural principles from the brief are binding:

1. Own application domain and operational data. 2. No rental data in trading systems and vice versa. 3. Own ledger and financial records. 4. Public site reads CMS and vehicle data from the backend. 5. Admin changes content and prices without frontend redeploy. 6. Server-side validation and concurrency protection for bookings. 7. Customer and identity data protected by access controls. 8. RLS and policies that are tested. 9. Audit trail for important changes. 10. Future consolidated reporting through controlled read-only aggregation, never shared write tables.

```mermaid
flowchart LR
  subgraph Browsers
    VIS["Visitor<br/>public landing"]
    STF["Staff<br/>/admin"]
  end
  subgraph Netlify["Netlify (new site)"]
    EDGE["Edge function<br/>injects published snapshot + SEO into HTML"]
    SPA["Static assets<br/>React app: public and admin entry points"]
  end
  subgraph SB["Supabase (new project; dev and prod separate)"]
    AUTH["Auth<br/>invite-only staff"]
    PG[("Postgres + RLS<br/>CMS, rental, finance,<br/>analytics, audit schemas")]
    ST[("Storage<br/>public: cms-media, vehicle-media<br/>private: handover, receipts")]
    FN["Edge Functions<br/>submit-booking, track, import-image,<br/>conversions, notify"]
    JOBS["Scheduled jobs<br/>hold expiry, retention"]
  end
  TS["Cloudflare Turnstile"]
  EXT["GTM, GA4, Meta Pixel/CAPI,<br/>email, WhatsApp links"]
  PMA["Perkasa Motors admin<br/>(separate; link-out only)"]

  VIS --> EDGE --> SPA
  VIS -- "public views, quote and availability RPC" --> PG
  VIS -- "booking request" --> FN
  VIS -- "events" --> FN
  FN --> TS
  FN -- "service role, validated" --> PG
  STF --> SPA
  STF --> AUTH
  STF -- "RLS-guarded CRUD and RPC" --> PG
  STF -- "signed uploads/reads" --> ST
  EDGE -- "read live snapshot (anon, cached)" --> PG
  JOBS --> PG
  FN --> EXT
  SPA -. "business selector" .-> PMA
```

## 2. Components

| Component | Responsibility | Notes |
|---|---|---|
| Public app | One-page landing, vehicle modal, booking form | Reads published snapshot and public views; no admin code on first load |
| Admin app | Operations, finance, marketing, website management | Lazy-loaded; **its code is public-fetchable**, so security is in the database |
| Edge function (Netlify) | Deliver HTML with live snapshot, meta tags, OG; short cache with stale-while-revalidate | Core of "publish without redeploy" and SEO; validated in spike S-1 |
| Postgres | Data, constraints, functions (quote, availability, transitions, posting) | Single source of truth and of rules |
| Supabase Auth | Staff identity, MFA | Sign-up disabled |
| Supabase Storage | Public media; private operational and financial files | Policies keyed on roles |
| Edge Functions (Supabase) | Public write paths, image import, conversions, notifications | Only place the service role key exists |
| Scheduled jobs | Hold expiry sweep, analytics retention | `pg_cron` or equivalent (verify availability on plan) |

## 3. Technology decision (ADR-001, **Proposed**)

**Decision to confirm (D-03):** React + TypeScript + Vite single-page application, public and admin entry points in one repo and one Netlify site, with a Netlify Edge Function injecting the published snapshot and SEO tags.

| Option | Pros | Cons / risks | Verdict |
|---|---|---|---|
| **A. Vite React SPA + edge snapshot injection** | Matches the Rumah123 reference (decision 2); light; one codebase; redeploy-free publish; no server runtime to run | Edge injection is custom code; must be proven for LCP and crawlers; two build concerns (public vs admin) | **Recommended**, gated by spike S-1 |
| B. Next.js (App Router) with on-demand revalidation | Native SSR and ISR; same framework as `perkasamotors.id` (reuse of patterns and possibly components if source is shared); strong SEO story | Heavier runtime on Netlify; more moving parts; the Perkasa OS source has not been seen (D-19); weaker alignment with "lightweight" | **Fallback** if S-1 fails or D-19 shows large reuse benefit |
| C. Pure SPA reading Supabase client-side | Simplest | Blank first paint, poor SEO and social previews, worse mobile LCP on paid traffic | Rejected for the public page |
| D. Static site regenerated on each publish (rebuild hook) | Excellent performance and SEO | Violates "no redeployment" principle and is slower to reflect edits | Rejected |

**Spike S-1 (Phase 1, T-01.2) exit criteria:** raw HTML contains hero, title, description and OG tags from the live snapshot; cached delivery path tested; mobile LCP and CLS baseline measured against the budgets; Instagram/Facebook in-app browser smoke test; ADR-001 updated to Accepted or switched to B.

**Other fixed choices.** TypeScript throughout; database access via the Supabase client with typed views and RPC; schema through SQL migrations only; validation with a shared schema library; unit and end-to-end tests as listed per epic. Libraries are chosen at implementation time and must justify their weight.

## 4. Environments, deployment and repository strategy

| Environment | Purpose | Data |
|---|---|---|
| Local | Development with a local Supabase stack | Seeded fake data |
| Dev (Supabase dev project + Netlify previews) | PR previews, integration tests | Fake data only |
| Prod (Supabase prod project + Netlify production site) | Live | Real data |

- **Repository:** dedicated, **private recommended** (D-02). Layout: `docs/`, `supabase/` (migrations, functions, tests, seed), `src/` (public, admin, shared), `netlify/` (edge functions, headers). No application code is created in this planning phase.
- **Branching:** `main` is production; work happens on short-lived feature branches merged by pull request; protected `main` requires green CI and review. The current default branch of `prakorso/perkasarental` is a bot branch with no `main`; **creating `main` and making it default needs owner approval** and is part of T-01.1.
- **CI:** typecheck, lint, unit tests, migrations on an ephemeral database, SQL and RLS tests, secret scan, dependency scan, build, performance check (from Phase 2).
- **Deploy:** Netlify builds from `main`; database migrations are applied by CLI to dev, then prod, with owner approval, designed to be backward compatible with the currently deployed frontend; Edge Functions deploy from the repo. No manual dashboard edits to production schema.
- **Rollback:** frontend via Netlify deploy rollback; content via publication rollback; database via forward-fix migration (destructive down-migrations are avoided); backups per plan.

## 5. Key runtime flows

### 5.1 Publish

```mermaid
sequenceDiagram
  participant O as Owner (admin)
  participant DB as Postgres
  participant E as Netlify edge
  participant V as Visitor
  O->>DB: edit draft sections (RLS: marketing/manager/owner)
  O->>DB: publish() compiles immutable snapshot, marks live
  V->>E: GET /
  E->>DB: read live snapshot + SEO (anon view, cached ~30 s)
  E-->>V: HTML with snapshot, meta, OG
  V->>DB: vehicles, availability, quote (public views/RPC)
```

### 5.2 Booking request, hold, confirmation

```mermaid
sequenceDiagram
  participant V as Visitor
  participant F as submit-booking function
  participant DB as Postgres
  participant S as Staff
  V->>F: request (turnstile token, idempotency key)
  F->>F: validate, throttle, verify Turnstile
  F->>DB: submit_booking_request() recompute quote, create customer, lead, booking(requested), NO block
  DB-->>F: booking_ref, lead_code
  F-->>V: confirmation + WhatsApp link with code
  S->>DB: place_hold(booking, hours)  (lazy-release expired, insert block; exclusion constraint)
  S->>DB: confirm_booking()          (convert block; fails if overlap)
  DB-->>S: ok or readable overlap error
```

### 5.3 Pricing and availability

Public clients call `get_busy_ranges(vehicle, from, to)` (ranges only) and `quote_booking(...)`. Both are `STABLE`, anon-executable, read-only functions over views; they expose no personal data and no internal fields.

## 6. Scalability and performance

- **Scale target (A-12):** about 100 vehicles, a few hundred bookings a month, tens of thousands of visits a month. The design is far below Postgres limits; the realistic constraints are plan quotas and cold starts.
- **Hot spots:** `web_events` (append-heavy): monthly partitioning or aggregation job if volume warrants; raw rows purged after 90 days. Calendar queries: GiST index on block ranges; composite indexes on booking status and dates. Public reads: cached snapshot at the edge; public views are narrow.
- **Public performance levers:** WebP/thumbnail variants, lazy images with dimensions, a small initial JavaScript budget, fonts with `display=swap`, consent-gated tags loaded after interaction where permitted.
- **Failure modes:** edge function failure falls back to the static shell with client fetch; Supabase outage means the site shows the last cached snapshot but booking submission fails with a clear WhatsApp fallback.

## 7. Operating cost considerations

**Indicative only; pricing and limits change and must be verified before commitment.**

| Item | Expectation | Confidence |
|---|---|---|
| Supabase production project | A paid plan is recommended for backups, no idle pausing and MFA/feature availability. Roughly tens of US dollars per month; the dev project can use a free tier or local stack | Medium; verify |
| Netlify | Free or low-cost tier likely sufficient at this scale; check commercial-use terms, edge function quotas and build minutes | Medium; verify |
| Domain and DNS | Annual cost | High |
| Cloudflare Turnstile, GTM, GA4 | Free | High |
| Meta CAPI | Free (server execution cost only) | Medium |
| Email provider for staff notifications | Free tier likely sufficient | Medium |
| WhatsApp Business API (P2) | Per-conversation or per-message fees plus provider fee; approval time | Low; verify before D-11 |
| Error tracking and uptime | Free tiers likely sufficient | Medium |
| Storage and bandwidth | Images are compressed (about 100 to 300 KB); tens of vehicles are well under typical free allowances | Medium |

Cost controls: image compression at upload, event retention limits, avoiding always-on infrastructure, single Supabase region close to Indonesia (verify availability).

## 8. Architecture decision records

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Vite React SPA with edge snapshot injection (fallback Next.js) | **Proposed**; gated by S-1 and D-03 |
| ADR-002 | Dedicated repo, Netlify site and Supabase projects; no shared data or credentials with Perkasa Motors | **Accepted** (owner decisions 3 and 4) |
| ADR-003 | Rules in the database: exclusion constraint for overlaps, state-machine function, immutable ledger | Proposed |
| ADR-004 | Booking requests never block; holds and confirmed bookings do | **Accepted** (owner decisions 7 and 8) |
| ADR-005 | Blocks stored as time ranges and the rental-day rule is configuration (D-04 unresolved) | Proposed |
| ADR-006 | Double-entry immutable ledger with posting rules and source tags | Proposed (D-18) |
| ADR-007 | First-party analytics collector plus GA4/GTM/Meta; no reliance on GA4 API for the dashboard | Proposed |
| ADR-008 | Published content as immutable snapshots with rollback; vehicles read live | Proposed |
| ADR-009 | Business selector is a link-out component; no shared identity in MVP | **Accepted** for MVP (owner decision 5) |
| ADR-010 | Future consolidated reporting via read-only aggregate API, never shared write tables | Proposed (P3) |

## 9. Relationship to existing systems

- **Perkasa Motors site and admin (`perkasamotors.id`)**: separate Next.js app and Supabase project. Used as UX reference only; not read or written. Business selector links to its admin.
- **`financeperkasamotors`**: trading finance with a different technology and security history. **No code, schema or function is reused.** Conceptual lessons adopted: tamper-evident audit, explicit lockdown evidence, no secrets in documentation, deny-by-default grants.
- **Rumah123 LPWA**: pattern reference (Supabase-direct SPA, lazy admin, preview and publish).
- **Perkasa AI Operating Model**: its rule that Supabase is business truth and GitHub is specification truth is adopted. The optional domain events outbox (PLAT-006) leaves a clean seam for a later agent layer; no AI agent is built here.
