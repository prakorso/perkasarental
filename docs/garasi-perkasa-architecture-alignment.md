# Garasi Perkasa — Architecture Alignment (pre-implementation)

Status: **planning only. No application code, schema, or infrastructure has been created.** Supersedes the architecture parts of `garasi-perkasa-architecture-audit.md` where they differ.

---

## 0. Repository safety check (performed read-only)

| Check | Result |
|---|---|
| Current branch | `claude/amazing-hamilton-95ao8m`, tracking `origin/claude/amazing-hamilton-95ao8m`, working tree clean |
| Commits | One only: `610dba7` "Add Garasi Perkasa technical discovery and architecture audit" |
| Audit report location | `docs/garasi-perkasa-architecture-audit.md` at `610dba7`, on that branch only |
| Remote | `github.com/prakorso/perkasarental` |
| Default branch | **`claude/amazing-hamilton-95ao8m`**: it is the only branch, so GitHub treats it as the default. There is no `main`. |
| Other content / PRs | Repo is otherwise empty. There are no pull requests. No production code exists to overwrite. |
| **Visibility** | **Public.** The audit report is therefore publicly readable. It contains no credentials, keys, customer data, or the reference's Supabase URL. It does name the reference site and discuss its internals, so decide whether that is acceptable (Q1). |

Implications:
- Nothing existing can be damaged, but the repo has no proper trunk. Before implementation, create `main` (see §9) and stop using the bot branch as default.
- Decision 4 asks for a **dedicated** repo. `perkasarental` is empty and could be that repo (renamed, made private), or a new one can be created. This needs a decision (Q1). I have not created or changed any repository.

**Screenshot caveat:** the "MKT Dashboard" screenshot was **not attached to this conversation and I found no image in the environment**. I have not seen it. The selector and sidebar in §6 are therefore built from a generic pattern and **must be reconciled against the screenshot** before UI work (Q2). I won't guess at its colours, layout or labels.

---

## 1. Updated system architecture

Three fully separate resources, none shared with Perkasa Motors Trading: a **new GitHub repo**, a **new Netlify site**, a **new Supabase project (prod)**. One additional Supabase project (or local stack) for dev.

```mermaid
flowchart LR
  subgraph Visitor["Visitor browser"]
    L["One-page landing<br/>fleet grid, vehicle modal, booking form"]
  end
  subgraph Staff["Staff browser"]
    AD["/admin SPA (lazy chunk)<br/>sidebar + business selector"]
  end
  subgraph NL["Netlify (new site)"]
    ST["Static Vite + React + TS build<br/>CSP headers, SPA fallback"]
  end
  subgraph SB["Supabase (new project, isolated)"]
    AUTH["Auth: admins only<br/>sign-ups disabled"]
    PG[("Postgres + RLS<br/>vehicles, images, rates,<br/>bookings, vehicle_blocks, admins")]
    STOR[("Storage: vehicle-images<br/>public read, admin write")]
    EF["Edge Function submit-booking<br/>Turnstile check, validation"]
    CRON["pg_cron: expire holds"]
  end
  TS["Cloudflare Turnstile"]
  WA["WhatsApp wa.me handoff"]
  MKT["Perkasa Motors Trading admin<br/>(untouched)"]

  ST --> L & AD
  L -- "anon SELECT via public views" --> PG
  L -- "busy ranges RPC (dates only)" --> PG
  L -- "POST booking request" --> EF
  EF -- verify --> TS
  EF -- "service role RPC" --> PG
  L -- images --> STOR
  L -. "after submit" .-> WA
  AD --> AUTH
  AD -- "CRUD under RLS + RPC" --> PG
  AD -- upload --> STOR
  CRON --> PG
  AD -. "business selector = link-out only" .-> MKT
```

Principles:
1. **All rules that must never be wrong live in Postgres** (overlap prevention, status transitions, hold expiry). The UI is a convenience over them.
2. **One privileged write path for anonymous users:** the `submit-booking` Edge Function. Anonymous users get no direct table writes and no execute rights on write functions.
3. **No shared identity, data, or credentials with Trading.** The selector only links out.
4. Everything else is deliberately absent: no custom server, queues, realtime, payments, customer accounts.

---

## 2. Database schema and relationships

Conventions: `uuid` primary keys, `timestamptz` for events, **`date` ranges for rental periods** (see §3), money as integer IDR, all tables in `public` with RLS enabled and **default deny**.

```mermaid
erDiagram
  vehicles ||--o{ vehicle_images : has
  vehicles ||--o{ vehicle_rates : prices
  vehicles ||--o{ bookings : "requested for"
  vehicles ||--o{ vehicle_blocks : "occupied by"
  bookings ||--o| vehicle_blocks : "holds or confirms via"
  bookings ||--o{ booking_events : "audit trail"
  admins ||--o{ booking_events : "actor"
```

```text
vehicles                          -- ONE ROW PER PHYSICAL CAR (decision 6)
  id, slug unique, display_name, brand, model, year, color,
  category, seats, transmission, fuel, description, features text[],
  plate_number unique              -- internal, never exposed publicly
  vin_or_notes                     -- internal
  status: draft | active | maintenance | retired
  is_published bool                -- shown on the website
  model_group text null            -- optional: future "group identical cars" display
  sort_order, created_at, updated_at

vehicle_images
  id, vehicle_id fk cascade, path_full, path_thumb, alt, position, is_cover
  unique (vehicle_id) where is_cover

vehicle_rates
  id, vehicle_id fk, with_driver bool,
  daily int not null, weekly int null, monthly int null, deposit int null
  unique (vehicle_id, with_driver)

bookings                          -- the customer's REQUEST and its lifecycle
  id, reference unique (e.g. GP-2412-0042),
  vehicle_id fk,
  pickup_date date, return_date date,        -- [pickup, return)
  with_driver bool, pickup_location text, notes text,
  customer_name, customer_phone, customer_email null,
  consent_at timestamptz,                    -- privacy consent timestamp
  status: requested | on_hold | confirmed | completed | cancelled | rejected
  estimated_total int null, final_total int null,
  hold_expires_at timestamptz null,          -- mirrors the active hold, for display
  source text, created_at, updated_at
  check (return_date > pickup_date)

vehicle_blocks                    -- THE AVAILABILITY LEDGER (single source of truth)
  id, vehicle_id fk,
  period daterange not null,                 -- [start, end)
  kind: hold | confirmed | maintenance | owner_use
  booking_id fk null,                        -- null for maintenance / owner_use
  expires_at timestamptz null,               -- only for kind = hold
  released_at timestamptz null,              -- set on expiry / cancel / complete
  created_by uuid null, created_at
  EXCLUDE USING gist (vehicle_id WITH =, period WITH &&)
          WHERE (released_at IS NULL)        -- requires btree_gist
  check (kind <> 'hold' OR expires_at IS NOT NULL)

booking_events                    -- append-only audit trail
  id, booking_id fk, from_status, to_status, actor uuid null (null = system/customer),
  note, created_at

admins
  user_id pk -> auth.users, role: owner | staff, display_name, created_at

site_settings                     -- single-row config
  whatsapp_number, business_name, default_hold_hours, max_hold_hours,
  buffer_days, max_booking_days, advance_booking_days, terms_text

booking_attempts                  -- throttling only, pruned daily
  id, phone_hash, ip_hash, created_at
```

Why two tables for bookings and blocks: a **booking is a conversation** (many can overlap, since requests don't block). A **block is a physical fact** (a car can't be in two places). Keeping them apart lets the database enforce the fact with one constraint, while requests stay unconstrained.

Public exposure is via **views and one function only** (§7), never the base tables.

---

## 3. Vehicle inventory and availability logic

**Inventory (decision 6).** Each car is a `vehicles` row with its own plate, photos and rates. The website lists **one card per physical car**. Tradeoff, stated plainly: three identical cars means three listings and three photo sets. The nullable `model_group` column leaves room to group them later without a migration, but I recommend **not** building grouping in the MVP (Q6).

**Rental period semantics (proposed, needs approval).** Calendar-day granularity, **pickup date inclusive, return date exclusive**: `[pickup, return)`. So a car returned on the 10th can be picked up by someone else on the 10th; a 3-night rental from the 5th returns on the 8th. A configurable `buffer_days` (default 0) widens the stored block for cleaning/turnaround. Times of day are notes, not enforced. If the business prices by 24-hour periods with hourly overruns, this must change (Q4).

**What blocks availability (decisions 7 and 8):**

| Thing | Blocks dates? | How |
|---|---|---|
| Booking in `requested` | **No** | No `vehicle_blocks` row. Many requests may overlap. |
| Booking in `on_hold` | **Yes, until `expires_at`** | `vehicle_blocks` row, `kind='hold'` |
| Booking `confirmed` | **Yes, until released** | `kind='confirmed'` |
| Maintenance / owner use | Yes | `kind` set accordingly, no booking |
| `completed`, `cancelled`, `rejected` | No | block `released_at` set |

**Overlap rule.** The exclusion constraint makes it **impossible for two unreleased blocks to overlap on one vehicle**, regardless of what the UI or an API client does. That covers hold-vs-hold, hold-vs-confirmed and confirmed-vs-maintenance.

**Expiry without relying on a scheduler.** An exclusion constraint cannot reference `now()`, so an expired-but-unreleased hold would still block. Two layers:
1. **Lazy release (authoritative):** every function that creates a hold or confirmation first runs `UPDATE vehicle_blocks SET released_at = now() WHERE vehicle_id = $1 AND kind='hold' AND expires_at <= now() AND released_at IS NULL` in the same transaction. Correctness does not depend on cron.
2. **`pg_cron` sweep every few minutes:** releases expired holds globally, returns the booking to `requested` and writes a `booking_events` row, so the admin sees "hold expired".

Public availability queries also filter `kind <> 'hold' OR expires_at > now()`, so an expired hold never shows as busy even before the sweep.

**Pending requests vs. confirmations.** When one booking is confirmed, other overlapping `requested` bookings are **not auto-rejected**. The admin UI flags them "dates no longer available" and staff reject or reschedule them manually. Auto-rejecting customers silently is a business decision, not a technical default.

**Confirming a hold.** `on_hold → confirmed` converts the same block row (`kind='confirmed'`, `expires_at=null`) in one statement, so there is no window in which the car is unprotected.

**Quote.** `estimate_price(vehicle, dates, with_driver)` is an RPC returning an **indicative** total from `vehicle_rates` (monthly/weekly blocks used where provided, remainder at daily). It is shown as "estimated", and staff set `final_total`.

---

## 4. Booking lifecycle and temporary hold rules

```mermaid
stateDiagram-v2
  [*] --> requested: customer submits form
  requested --> on_hold: staff places hold (fails if dates taken)
  requested --> confirmed: staff confirms directly (fails if dates taken)
  requested --> rejected: staff rejects
  on_hold --> confirmed: staff confirms (same block row converted)
  on_hold --> requested: hold expires or staff releases
  on_hold --> cancelled: staff or customer cancels
  confirmed --> completed: car returned
  confirmed --> cancelled: cancelled
  rejected --> [*]
  cancelled --> [*]
  completed --> [*]
```

Hold rules (proposed defaults, all configurable in `site_settings`, needing approval, see Q5):
- **Who places holds:** admin/staff only. Customers cannot hold a car. This is what keeps the public form abuse-proof.
- **Duration:** default 24 h, maximum 72 h. Extending is allowed up to the maximum from the original hold start.
- **Expiry:** returns the booking to `requested` and notifies the admin dashboard (no customer auto-message in MVP).
- **A hold may not be placed or confirmed** if it overlaps another unreleased block on that vehicle. The attempt returns a readable error ("Dates overlap with GP-… hold until …").
- **Allowed transitions** are enforced in a single `transition_booking(booking_id, to_status, note)` function (security definer, admin-only) that checks the table above, writes `booking_events`, and manages the block row atomically. Direct `UPDATE bookings SET status` is not granted to the client.
- **Customer-facing:** the form creates only `requested`. The confirmation screen says "request received, not yet confirmed" and offers a WhatsApp link with the booking reference.

---

## 5. Image upload and storage architecture

- **Bucket** `vehicle-images`: public read, **admin-only insert/update/delete** via storage policies keyed on `is_admin()`. Bucket-level `allowed_mime_types` (`image/webp`, `image/jpeg`, `image/png`) and `file_size_limit` (e.g. 1 MB) as a second guard.
- **Path:** `vehicles/{vehicle_id}/{uuid}-full.webp` and `-thumb.webp`. Random names prevent guessing and cache collisions.
- **Client-side processing before upload:** the browser resizes to **1600 px max edge → WebP (~100–300 KB)** and a **480 px thumbnail**. Two files are uploaded per image. I'm avoiding Supabase's server-side image transformation because it is believed to be a paid-tier feature (**needs verification**).
- **Limits:** ≤ 10 images per vehicle, one cover image, drag-to-reorder (`position`).
- **Delete flow:** remove DB row and both storage objects from the admin client in one action; failures leave an orphan file, which is harmless. An optional periodic orphan-cleanup script can come later.
- **Serving:** public URLs from Supabase's CDN with long cache headers. The website uses `thumb` in the grid and `full` in the modal (`loading="lazy"`, explicit width/height to avoid layout shift).
- **Not in MVP:** customer uploads (licence/ID), video, URL-paste of third-party images.

---

## 6. Admin dashboard navigation structure

Layout: **left sidebar + top-of-sidebar business selector + content area**, per the screenshot reference (**unseen, see §0**).

```text
┌─ Sidebar ─────────────┐
│ [ Business selector ▾ ]│  Garasi Perkasa (current)
│                        │  Perkasa Motors Trading → opens its admin URL (link-out)
│ Dashboard              │  /admin
│ Bookings               │  /admin/bookings   (tabs: Requests · On hold · Confirmed · History)
│ Calendar               │  /admin/calendar   (per-vehicle timeline, blocks + bookings)
│ Vehicles               │  /admin/vehicles, /admin/vehicles/new, /admin/vehicles/:id
│ ─────────────          │
│ Settings               │  /admin/settings   (site, holds, WhatsApp; owner only)
│ Admin users            │  /admin/users      (owner only)
│ Sign out               │
└────────────────────────┘
```

- **Dashboard:** counts of new requests, holds expiring in the next 24 h, today's pickups/returns, vehicles in maintenance.
- **Booking detail:** customer details with WhatsApp button, vehicle and dates, **conflict badge** if overlapping bookings exist, action buttons driven by the allowed transitions, event timeline.
- **Business selector:** a `<BusinessSwitcher>` component fed by a static config `[{name, url, current}]`. The current business is highlighted; choosing the other navigates to its URL. There is **no shared session**, so the other app asks for its own login. It's built as a self-contained component so it can later be dropped into the Trading admin, but **I will not touch that repo**.
- Routing: real nested React Router routes (the reference used state-only views, which lose deep links and the back button).

---

## 7. Security and Supabase RLS plan

**Identity:** `admins(user_id, role)` plus `is_admin()` and `is_owner()` security-definer functions with a fixed `search_path`. Email sign-up **disabled**; admins invited by the owner. Strong passwords; MFA recommended for owner accounts (**verify availability on the chosen plan**).

**Principle:** RLS on every table, no policy = no access, the anon role is granted only what's listed here.

| Object | anon (public) | authenticated admin | Notes |
|---|---|---|---|
| `vehicles` (base table) | none | staff: select/insert/update; owner: also delete | `plate_number` and internal notes never reach anon |
| `public_vehicles` **view** | select | select | Only safe columns, only `is_published AND status='active'` |
| `vehicle_images`, `vehicle_rates` | select via views limited to published vehicles | full CRUD (staff/owner) | |
| `bookings` | **none** | select/update through RPC; no direct delete | Contains PII |
| `vehicle_blocks` | **none** | select; writes via RPC only | |
| `get_busy_ranges(vehicle, from, to)` RPC | execute | execute | Returns date ranges only, never names or booking ids |
| `submit_booking_request(...)` RPC | **no execute** | no execute | Callable only by `service_role` from the Edge Function |
| `transition_booking`, `place_hold`, `extend_hold` | none | execute (after `is_admin()` check inside) | |
| `booking_events` | none | select; inserted by functions | Append-only |
| `admins`, `site_settings` (write) | settings public-subset view only | owner writes | |
| `booking_attempts` | none | none | service role only |
| Storage `vehicle-images` | read | insert/update/delete | See §5 |

**Booking abuse controls (anonymous write path):**
1. Edge Function validates input (zod-style): name length, phone format, dates in allowed window (`advance_booking_days`, `max_booking_days`), vehicle is published.
2. **Cloudflare Turnstile** token verified server-side. Needs a free Cloudflare account and a secret stored as a Supabase Edge Function secret.
3. Throttle by hashed phone and hashed IP (`booking_attempts`), e.g. max 3 requests per phone per hour. *This is a speed bump, not a guarantee; determined attackers rotate IPs and numbers.*
4. Honeypot field.
5. Duplicate guard: same phone + vehicle + overlapping dates within 24 h returns the existing reference.
- Fallback if Turnstile is rejected: an RPC with honeypot and throttle only. I'd consider that weaker because an anon key is public and the RPC can be scripted directly.

**Other:**
- Only the **publishable** key ships in the frontend bundle. The service-role key exists solely as an Edge Function secret and is never in Netlify env vars exposed to the build.
- Because admin code ships to every visitor (as in the reference), nothing relies on hiding it. **RLS tests are a release gate:** a SQL/script test suite that runs as `anon` and as a non-admin authenticated user and asserts every table above is unreadable and unwritable.
- Netlify headers: CSP (allow only the Supabase origin, Turnstile and fonts), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'` for the admin.
- Personal data (name, phone, optional email) with a consent checkbox and `consent_at`. A retention rule (e.g. anonymise bookings after N months) is proposed (Q10). **Indonesian data-protection obligations need legal verification; this is not legal advice.**
- No `noindex` on the public page (unlike the reference). `/admin` gets `noindex`.
- Backups/plan limits: free-tier idle pausing and the lack of point-in-time recovery are **believed** true but **need verification at setup time**; budget for a paid plan before real customers.

---

## 8. Revised MVP task breakdown and estimates

Assumptions: one experienced full-stack developer, working days, Supabase/Netlify accounts and the fleet data/photos available when needed, Indonesian-language UI only. Estimates are ranges, **medium-low confidence until the screenshot, hold rules and date semantics are approved**. They include self-testing but not client revision cycles.

| # | Task | Complexity | Est. days |
|---|---|---|---|
| 0 | Repo, branch protection, Netlify + Supabase (dev/prod) setup, env/secrets, CI lint/build | Low | 1–2 |
| 1 | Schema migrations: tables, enums, views, `btree_gist` exclusion constraint, seed data | Medium | 2–3 |
| 2 | RLS policies, `is_admin`, storage policies, **RLS test suite** | **High** (risk-critical) | 3–4 |
| 3 | SQL functions: `get_busy_ranges`, `estimate_price`, `place_hold`, `extend_hold`, `transition_booking`, lazy release, `pg_cron` expiry; SQL tests for overlap/expiry/transitions | **High** | 4–6 |
| 4 | Edge Function `submit-booking` + Turnstile + throttling | Medium | 2–3 |
| 5 | Admin shell: auth, guards, sidebar, business selector, routing | Medium | 3–4 |
| 6 | Admin vehicles: list, form, rates, image upload/reorder/cover | Medium–High | 5–7 |
| 7 | Admin bookings: tabs, detail, actions, conflict badges, event timeline | Medium–High | 4–6 |
| 8 | Admin calendar timeline + manual maintenance/owner-use blocks | Medium–High | 3–5 |
| 9 | Admin dashboard widgets, settings, admin users | Low–Medium | 2–3 |
| 10 | Public landing: sections, fleet grid, vehicle modal + gallery, SEO basics | Medium | 4–6 |
| 11 | Booking form: date picker with busy ranges, estimate, validation, Turnstile, confirmation + WhatsApp handoff | Medium–High | 3–5 |
| 12 | Responsive/accessibility pass, headers/CSP, error states, loading states | Medium | 2–3 |
| 13 | End-to-end test pass, security review, production deploy, handover doc | Medium | 3–4 |

**Total: about 41–61 working days**, or roughly 8–12 weeks for one developer, with ~20% contingency already reasonable inside the ranges.

This is **substantially higher than my earlier 20–31 day estimate.** The difference is real, not padding: holds with expiry, an audited state machine, a hardened anonymous write path with Turnstile, an RLS test suite, and a dedicated environment setup were not in the first scope. If the schedule is the constraint, the honest options for cutting scope are, in order: drop the calendar timeline (task 8, −3–5 d; use a simple per-vehicle list), drop the dashboard widgets, defer `extend_hold`, and use Turnstile-less throttling (not recommended). A realistic **minimum viable cut** (tasks 0–7, 10–13 with a basic vehicle availability list) is about 33–48 days.

Suggested milestones: **M1** data layer + RLS + tests (tasks 1–4) · **M2** admin usable for fleet and bookings (5–7) · **M3** public site live in preview (10–11) · **M4** hardening and launch (12–13, 8–9 as time allows).

---

## 9. GitHub repository and deployment strategy

**Repository (needs decision, Q1):**
- Dedicated repo for Garasi Perkasa only. Either rename/reuse the empty `prakorso/perkasarental` or create a new one. I recommend **private**: the code itself isn't secret, but migrations and policy files document the security posture.
- **Fix the trunk first:** create `main` from the first clean commit and make it the default branch; keep `claude/amazing-hamilton-95ao8m` and the audit commit as history (or move the docs under `docs/`). Branch protection on `main`: PR required, build check required.
- Branching: `main` (production) ← feature branches via PR. Implementation work happens only on dedicated feature branches (e.g. `feat/schema`, `feat/admin-vehicles`), never directly on `main`, and never in any Trading repo.
- Layout (proposed, one repo, one app):
  ```text
  /docs            audit, alignment, ADRs
  /supabase        migrations/, functions/submit-booking, tests/, seed.sql, config.toml
  /src             app (public/, admin/, shared/ components, lib/supabase client)
  /public          _redirects, _headers, static assets
  ```

**Supabase:**
- Two projects: **dev** and **prod** (or local Supabase stack for dev via CLI/Docker). Supabase branching is believed paid-only, so I'm not designing around it. The free-tier project count limit **needs verification**.
- All schema changes are **migration files in the repo**, applied with the Supabase CLI: first to dev, then prod, **manually approved**, never edited by hand in the prod dashboard.
- Edge Function deployed from the repo; secrets (service role, Turnstile secret) set in Supabase only.

**Netlify:**
- New site connected to the new repo. `main` → production, PRs → deploy previews pointed at **dev** Supabase. Build: `vite build`, publish `dist`.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable), `VITE_TURNSTILE_SITE_KEY`, `VITE_TRADING_ADMIN_URL`. **No secrets.** Production env and preview env differ.
- `_redirects` SPA fallback, `_headers` with CSP/security headers; custom domain + HTTPS (Netlify-managed).

**Release flow:** PR → CI (typecheck, lint, build, SQL tests against local Supabase) → preview deploy → review → merge to `main` → Netlify prod deploy; DB migrations applied just before merging, in a backward-compatible way.

---

## 10. Scope guard (explicitly not building)

Marketplace features, customer accounts, payment gateway/deposits online, AI chatbot, finance/accounting integration, mobile app, SSO with Trading, WhatsApp Business API automation, customer document uploads, multi-language, reviews.

---

## 11. Decisions and information needed before implementation

1. **Repo:** reuse/rename `prakorso/perkasarental` (currently public, default branch is a bot branch) or create a new one? Private? The audit report has been public since the last push: acceptable, or should it be removed from public view?
2. **Screenshot:** please re-attach the MKT Dashboard screenshot. I haven't seen it, and the sidebar/selector spec depends on it.
3. **Admins:** how many, and is **owner / staff** the right role split?
4. **Date semantics:** calendar-day `[pickup, return)` with optional buffer days. Or 24-hour periods / hourly? Time zone is assumed Asia/Jakarta (WIB). Max rental length and advance-booking window?
5. **Holds:** staff-only, 24 h default / 72 h max, auto-returns to `requested` on expiry. Confirm or adjust. Should holds be placeable on a vehicle with a *pending* overlapping request (my assumption: yes)?
6. **Listing:** one card per physical car OK for MVP, with grouping deferred?
7. **Pricing:** per-day with optional weekly/monthly rates and a driver option, **estimate only** with staff-set final price. Any deposit/fees to display?
8. **Turnstile:** OK to require a Cloudflare account (free) for spam protection, or prefer a weaker fallback?
9. **WhatsApp:** link handoff only; which number is shown, and who monitors it?
10. **Customer data:** collect name, phone, optional email only; retention period for old bookings?
11. **Budget:** paid Supabase plan before launch (backups, no idle pause)?
12. **Brand/domain/content:** domain, logo, colours, fleet data and photos, copywriting, FAQ and terms text: who supplies them, and by when?
13. **Estimate:** accept the revised 41–61 day range, or prefer the reduced-scope cut in §8?

**Approval gate:** no code, schema, repository, Netlify, or Supabase changes will be made until this document is reviewed and at least items 1–5 are answered.
