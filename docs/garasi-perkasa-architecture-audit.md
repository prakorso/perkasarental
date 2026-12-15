# Garasi Perkasa — Technical Discovery & Architecture Audit

Status: **investigation only, awaiting product-owner review.** Nothing has been built, deployed, or modified. No login was attempted and no database or API was contacted.

---

## 0. Read this first: the reference is not what the brief assumed

| Brief assumption | What the evidence shows |
|---|---|
| The reference is a vehicle-trading / finance admin | The page title is "Rumah123". It is a **landing-page builder for paid-traffic property campaigns**. Its admin screen is titled "LPWA Pages" (landing page → WhatsApp). |
| It has a Perkasa Motors ↔ other business selector | **No business selector exists** in the admin bundle. The only top-level actions are Webinar Registrants, New Page and Sign Out. |
| Its source may be available | **No source repo and no source maps** (`*.js.map` returns 404). Everything below is inferred from the public production bundle. |

Consequences:
- Items 3 and 4 of the brief are only partly answerable. The backend is inferable. The business dropdown has no precedent in this reference and has to be designed fresh (§4).
- The reference is useful for its **stack and its auth/authorization pattern**. It is not useful as a domain model for rentals.

**Method and limits.** I fetched the public HTML, `robots.txt`, and the production JS/CSS chunks (the main bundle, `AdminApp`, `mediaSlots`, `PropertyLandingPage`) and read their structure. I did not authenticate, did not call the Supabase endpoint embedded in the bundle, and did not record any keys, data or customer information. The admin UI itself was never rendered (it needs a login). Its screens are inferred from code strings.

---

## 1. Technical audit of the reference

### Stack (all inferred from the bundle)

| Layer | Finding | Confidence |
|---|---|---|
| Frontend | React 19.2 SPA built with Vite, code-split into chunks; Tailwind-style utility CSS | High |
| Routing | React Router 7 in client-side library mode. Routes: `/lgp/:projectSlug/:variantSlug?`, `/p/...`, `/lgp/webinar/:eventSlug`, `/lgp/__preview`, `/admin/*` and `/lgp/admin/*`, and `*` (not found) | High |
| Admin loading | `AdminApp` is a `React.lazy` chunk (about 300 KB), so public visitors don't download it on first load. The chunk is still publicly fetchable. | High |
| Admin navigation | A **single route (`/admin/*`) with no sub-routes**. Views (page list, page editor, analytics, registrants) are switched by component state. There is no sidebar. | Medium (inferred from the absence of nested route strings) |
| Admin layout | Header, then a card list, then an editor with a live preview iframe (desktop/mobile toggle). Editor sections are driven by a field-schema config (`text`, `textarea`, `select`, `number`, `media`, `list`). | High |
| Backend | **Supabase called directly from the browser** (`supabase-js`: PostgREST, Auth, Storage, Realtime, Functions clients are all bundled). There is no custom API server. No `/api` or `/.netlify/functions` calls. | High |
| Database | Tables `lpwa_pages`, `lpwa_page_variants`, `lpwa_page_sections` (JSON `content` per section), `lpwa_page_variant_hidden_sections`, plus `project_index` (no `lpwa_` prefix). | High on names, Medium on any inference about sharing |
| Authorization | Email + password sign-in via Supabase Auth. After login the UI calls RPCs `lpwa_is_admin` and `lpwa_can_view_webinar_registrants`. Reads and writes are plain table calls, so **security rests on RLS and RPC checks, not on the UI**. | High that RPCs exist. Medium that RLS enforces them (can't verify from outside) |
| Analytics | RPC `lpwa_page_analytics` (visits, WhatsApp click-through, scroll depth, 90-day raw retention, bot filtering). Meta Pixel (`fbq`) on public pages. | High |
| Image storage | The admin has a file picker and also accepts "paste an image/video URL". The Storage client is bundled and an upload helper exists. The bucket name is not visible in static analysis. | Medium |
| Deployment | Netlify static hosting (SPA fallback to `index.html`), assets under `/lgp/assets/`, `noindex` meta and `Disallow: /` in robots. | High |
| Conversion path | The CTA is **WhatsApp**, not an in-app booking form. | High |

### Observations worth carrying forward
1. **No custom backend** is a proven pattern for this team: SPA plus Supabase plus RLS, deployed on Netlify.
2. **Authorization as an RPC** (`is_admin()` evaluated server-side, UI just reflects it) is clean and cheap.
3. **Schema-driven editor** (a field config renders the form) is nice but **over-engineered for vehicles**. A rental fleet has a fixed schema, so use a normal form.
4. Weakness to avoid: the admin code is public. That is acceptable only if RLS is airtight, and it needs to be verified for the new project, not assumed.
5. The `lpwa_` prefix and an unprefixed `project_index` hint that this Supabase project may be **shared with other apps**. Medium confidence. Do not repeat that for Garasi Perkasa (§6).

---

## 2. Recommended architecture (simplest suitable)

**One new, dedicated Supabase project + one small React/Vite app on Netlify.** There is no custom server, no queue and no cache.

```mermaid
flowchart LR
  subgraph Browser
    P["Public one-page site<br/>(vehicle grid, detail modal, booking form)"]
    A["/admin (lazy chunk)<br/>login, vehicles, bookings, calendar"]
  end
  subgraph Netlify["Netlify (static hosting, new site)"]
    S["Vite + React + TS build"]
  end
  subgraph SB["NEW Supabase project (isolated)"]
    AU["Auth<br/>(email+password, admins only)"]
    DB[("Postgres + RLS<br/>vehicles, images, rates,<br/>bookings, blocks")]
    ST[("Storage<br/>vehicle-images, public read")]
    EF["Edge Function / RPC<br/>create_booking<br/>(validate, overlap check, rate-limit)"]
  end
  WA["WhatsApp (wa.me link)<br/>owner notification"]
  T["Perkasa Motors admin<br/>(existing, untouched)"]

  S --> P & A
  P -- "anon read: published vehicles" --> DB
  P -- "booking request" --> EF --> DB
  P -- "images (CDN)" --> ST
  A --> AU
  A -- "admin CRUD under RLS" --> DB
  A -- "upload" --> ST
  P -. "wa.me deep link" .-> WA
  A -. "business switcher = plain link-out only" .-> T
```

Why this and not the alternatives:

| Option | Verdict |
|---|---|
| **Vite + React + Supabase on Netlify** (recommended) | Same skills and tooling as the reference. Free or low-cost tier fits the scale. Postgres can enforce no double bookings. |
| Static site + Google Sheets / Airtable | Cheapest at first, but a poor fit: no real availability logic, weak auth, images are awkward. Rejected for admin features. |
| Next.js / SSR | Better SEO, but it adds a server runtime and deployment surface. Only worth it if organic search is the main acquisition channel (open question Q6). |
| Reuse the existing Perkasa Supabase project | **Rejected.** The brief requires isolation, and a shared project means shared blast radius, shared auth and shared backups. |
| Separate repos for site and admin | Not needed at this scale. One repo with the admin as a lazy route is enough. Splitting into two Netlify sites is a cheap later change if wanted. |

---

## 3. Public site scope

**One scrolling page** with anchors: Hero → Fleet → How it works → Pricing notes / terms → FAQ → Contact.
- **Fleet grid**: cards filtered by category (MPV, SUV, city car and so on). Each shows photo, name, seats, transmission and "from Rp X/day".
- **Vehicle detail modal**: image gallery, specs, rate table (daily / weekly / monthly, with or without driver), a "check availability" date picker, and a **Book** button. Use a URL hash like `#vehicle=slug` so a modal can be shared and the back button closes it.
- **Booking form** (in the modal): name, phone/WhatsApp, pickup and return dates and times, pickup location, notes. Dates that overlap an existing booking are disabled, and the server re-checks.
- After submit, show a confirmation with a pre-filled `wa.me` link so the customer can message the owner. **v1 is a request, not an instant paid reservation.** Staff confirm manually.
- Out of scope for v1: online payment, user accounts, customer ID/licence uploads, multi-language, reviews.

## 4. Business selector (Perkasa Motors ↔ Garasi Perkasa)

The reference has no precedent, so the recommendation is deliberately minimal:
- A small **`<BusinessSwitcher>`** dropdown in the admin top bar, driven by a **static config array** (`name`, `url`, `current`). Selecting the other business is a **plain link to that app's admin URL**.
- **No shared session, no shared database, no cross-app API.** Each admin has its own login. This is the price of keeping the systems isolated.
- If the owner later wants single sign-on, that is a separate decision with real security cost (shared identity provider or shared Supabase project). It is not in v1.
- The same component can render in the existing admin later, but modifying that repo is out of scope for this task.

---

## 5. Recommended database structure (new project, `public` schema)

Sketch only; naming and types would be finalised at implementation.

```text
vehicles
  id uuid pk, slug text unique, name text, brand text, category text,
  year int, seats int, transmission text, fuel text, plate_number text unique (admin-only),
  description text, features text[], status text  -- draft | published | maintenance | archived
  sort_order int, created_at, updated_at

vehicle_images
  id uuid pk, vehicle_id fk, storage_path text, alt text, position int, is_cover bool

vehicle_rates              -- separate table keeps pricing flexible without schema changes
  id uuid pk, vehicle_id fk, with_driver bool,
  daily int, weekly int null, monthly int null,   -- IDR integers, no floats
  deposit int null, valid_from date null, valid_to date null (seasonal, optional)

bookings
  id uuid pk, reference text unique, vehicle_id fk,
  customer_name text, customer_phone text, customer_email text null,
  start_at timestamptz, end_at timestamptz, with_driver bool,
  pickup_location text, notes text,
  quoted_total int null, status text  -- pending | confirmed | rejected | cancelled | completed
  source text, created_at, updated_at
  EXCLUDE USING gist (vehicle_id WITH =, tstzrange(start_at, end_at) WITH &&)
          WHERE (status = 'confirmed')            -- needs btree_gist extension

availability_blocks        -- maintenance, owner use, offline bookings
  id, vehicle_id fk, start_at, end_at, reason
  (also covered by the same overlap rule via a shared check or a second exclusion constraint)

admins        user_id uuid pk -> auth.users          -- who may use /admin
site_settings key/value: whatsapp_number, business_name, terms text, operating hours
```

Design notes:
- **One row per physical car** (unit-level) is the simplest way to guarantee no double booking. If the fleet will have several identical cars per model, ask (Q3).
- Only **confirmed** bookings block dates. Pending requests don't, so the owner decides. Alternative rules are in Q4.
- The exclusion constraint is the real defence against double booking. UI date-disabling is only a convenience.
- Store the **minimum personal data**: name, phone, optional email. Retention policy needed (Q9).

## 6. Backend scope (minimum)

| Capability | Mechanism |
|---|---|
| Vehicle CRUD, pricing, publish/unpublish | Admin → Supabase tables under RLS (`is_admin()`) |
| Image upload | Supabase Storage bucket `vehicle-images`: public read, admin-only write. Resize and convert to WebP in the browser before upload; cap file size and MIME type. |
| Availability | `vehicle_availability(vehicle_id, from, to)` RPC returning booked/blocked ranges only (no customer data) for the public calendar |
| Booking creation | **One** server-side entry point (`create_booking` RPC or Edge Function). Validates dates, checks overlap, rate-limits, rejects bots (honeypot, plus Cloudflare Turnstile if spam appears). **Anonymous users get no direct INSERT on `bookings`.** |
| Booking admin | List with filters, status changes, calendar view, manual/offline booking, block dates |
| Notifications | v1: admin badge plus the customer's `wa.me` link. Optional later: email via Edge Function. |
| Analytics | Defer. Add a privacy-friendly script if wanted. |

Not needed: a custom API server, payment gateway, message queue, realtime subscriptions, or a CMS-style section editor.

## 7. Admin dashboard scope

Login → **Bookings** (default; inbox with status chips) → **Calendar** (per-vehicle timeline) → **Vehicles** (list, edit form, image reorder, rates) → **Settings** (WhatsApp number, terms). Top bar holds the business switcher and sign-out. Plain sidebar plus routes (`/admin/bookings`, `/admin/vehicles/:id`) is simpler to maintain than the reference's state-only navigation.

## 8. Reusable components and opportunities

| Reuse from reference pattern | Notes |
|---|---|
| Supabase client + Auth guard + `is_admin()` RPC gate | Copy the **pattern**, not the code or project. |
| Lazy-loaded admin chunk | Keeps the public page light. |
| Image-upload field (file picker + URL fallback) | Drop the URL fallback for v1 to keep storage controlled. |
| Status chips, card list, confirm-before-destructive dialogs ("Archive / Delete") | Standard UI. Build small and fresh. |
| Mobile-first, light-only theming, Manrope-style single font | Design choice, not code. |
| WhatsApp as the primary conversion | Matches Indonesian rental behaviour. Keep it as the fallback even with a form. |

Build new: vehicle card + modal, date-range picker with disabled ranges, availability calendar, booking inbox, business switcher.
Suggested libraries: React Router, Tailwind, `react-day-picker`, `zod` for validation. Keep everything else out.

## 9. Security and deployment

- **Own Supabase project and own Netlify site.** Separate credentials, separate backups, separate domain. Nothing from the trading/finance systems is read, linked, or shared.
- **RLS on every table, default deny.** Public `SELECT` only via published vehicles/images/rates. Bookings are admin-only. Admin write requires membership in `admins`. Test with an anon key before launch.
- Never ship the service-role key to the browser. Only the publishable (anon) key goes in the bundle. It's public by design, so RLS is the only barrier.
- Disable public sign-up in Supabase Auth. Create admin users by invitation. Require strong passwords, and consider MFA.
- Booking abuse: server-side validation, rate limit by IP, honeypot, optional Turnstile.
- Storage: restrict MIME types and size, random object names, no user-uploaded files from the public in v1.
- Personal data: collecting names and phone numbers falls under Indonesia's personal-data protection law (UU PDP). Add a short consent line and a retention rule. **Needs verification with someone qualified; I'm not giving legal advice.**
- Headers on Netlify: CSP, `X-Content-Type-Options`, HSTS (Netlify gives HTTPS by default). Allow the new Supabase origin in the CSP.
- Backups and plan limits: **this needs verification at implementation time.** Free-tier Supabase projects may pause when idle and may lack point-in-time recovery. For a revenue-bearing booking system, budget for a paid plan. [Medium confidence: pricing and limits change.]
- Environments: a preview (branch deploy) and production. Migrations kept as SQL files in the repo, applied through the Supabase CLI, never edited by hand in production.
- Do **not** set `noindex` the way the reference does. This is an organic-discovery site, unlike the paid-traffic reference.

## 10. Roadmap and estimated complexity

Estimates are rough for one developer, with working days as order-of-magnitude and low confidence until scope is approved.

| Phase | Deliverable | Complexity | Est. |
|---|---|---|---|
| 0 | Approvals, brand assets, fleet data, domain, new Supabase + Netlify accounts | Low | 1–2 d (mostly waiting) |
| 1 | Schema, RLS, `is_admin`, storage bucket, seed with sample data, RLS tests | Medium | 2–3 d |
| 2 | Admin: auth, vehicles CRUD, image upload, rates | Medium | 4–6 d |
| 3 | Public one-pager: grid, modal, gallery, SEO basics | Medium | 3–5 d |
| 4 | Availability + booking submission (date picker, overlap, `create_booking`, anti-spam, WhatsApp handoff) | **High** (the riskiest part) | 4–6 d |
| 5 | Admin bookings inbox, calendar, manual blocks, status workflow | Medium–High | 4–6 d |
| 6 | Business switcher, hardening, security review, deploy, handover docs | Low–Medium | 2–3 d |

Roughly **20–31 working days** end to end. A usable **MVP without the calendar view (Phases 1–4 plus a basic bookings list)** is roughly 13–20 days.

## 11. Risks and assumptions

**Assumptions**
- A small fleet (tens of vehicles, not hundreds) and low traffic.
- Bookings are requests confirmed by staff; there is no online payment.
- Indonesian-language primary, IDR pricing.
- The owner already has or will create a new Supabase and Netlify account.

**Risks**
| Risk | Impact | Mitigation |
|---|---|---|
| Reference was misidentified, so patterns may not transfer | Wasted effort | §0 flags it. Confirm the correct reference or accept this one. |
| Double bookings | Direct revenue and trust loss | DB exclusion constraint plus a single booking entry point |
| Spam bookings | Admin noise | Honeypot, rate limit, Turnstile on demand |
| Misconfigured RLS | Customer phone numbers exposed | Default deny, anon-key tests before launch, review before go-live |
| Public admin code in the bundle | Exposes logic only, not data, if RLS is correct | Accept, don't rely on obscurity |
| Scope creep (payments, driver management, insurance, contracts) | Schedule | Hold to the v1 scope above |
| Free-tier limits (pausing, no PITR) | Downtime or data loss | Decide on a paid plan before launch |
| Sole-developer bus factor | Maintenance | Keep the stack boring and documented |

## 12. Questions requiring product-owner approval

1. **Reference:** is the Rumah123/LPWA admin the intended reference, or is there another dashboard (the actual Perkasa Motors admin) that should be audited? If the latter, please provide access or source.
2. **Isolation:** confirm a **brand-new Supabase project and Netlify site** with separate logins (no SSO) is acceptable.
3. **Fleet model:** one record per physical car (with plate) or per model with a quantity?
4. **Availability rule:** do pending requests block dates, or only confirmed ones? Is there a buffer between rentals (cleaning/return time)?
5. **Pricing model:** per 24-hour period or per calendar day? Weekly/monthly discounts? Driver option? Deposit? Fuel, delivery and out-of-town fees? Peak-season pricing?
6. **SEO:** is organic search a goal (which could justify static prerendering), or is traffic mainly WhatsApp and social?
7. **Booking confirmation:** staff-confirmed only, or any online deposit/payment in v1 (a large scope increase)?
8. **Notifications:** is WhatsApp-link-only acceptable, or are automatic WhatsApp/email alerts needed (WhatsApp Business API adds cost and approval time)?
9. **Customer data:** which fields are acceptable to collect, and how long should they be retained? Is a driver's licence/ID upload required (higher legal and security burden)?
10. **Admin users:** how many, and what roles (owner vs. staff)?
11. **Domain and brand:** domain name, logo, colours, and the fleet photos and specs. Who supplies them?
12. **Business switcher:** is a link-out dropdown sufficient, and what is the existing admin's URL? Is any change to that app permitted later?
13. **Budget:** is a paid Supabase plan acceptable?
14. **Language:** Indonesian only, or bilingual?

---

**Approval gate:** no implementation will start until this is reviewed and Q1–Q5 are answered.
