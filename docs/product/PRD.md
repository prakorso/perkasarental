# Garasi Perkasa OS — Product Requirements Document

| | |
|---|---|
| **Status** | **Draft v1.0 for owner review. Not approved. No implementation has started.** |
| **Date** | 2026-12-15 |
| **Scope of this document** | Product and architecture definition for Garasi Perkasa OS (car rental business) |
| **Single source of truth** | This PRD. Supporting documents are linked, never restated. If two documents disagree, this PRD wins; then open an entry in [DECISION_LOG](../tracking/DECISION_LOG.md). |

**Reading map.** Requirements (IDs, priority, acceptance criteria, phase): [SCOPE_AND_REQUIREMENTS](SCOPE_AND_REQUIREMENTS.md) · Traceability: [REQUIREMENT_TRACEABILITY](../tracking/REQUIREMENT_TRACEABILITY.md) · Architecture: [SYSTEM](../architecture/SYSTEM_ARCHITECTURE.md), [DATA](../architecture/DATA_ARCHITECTURE.md), [SECURITY](../architecture/SECURITY_ARCHITECTURE.md), [INTEGRATION](../architecture/INTEGRATION_ARCHITECTURE.md) · Plan: [DEVELOPMENT_ROADMAP](../roadmap/DEVELOPMENT_ROADMAP.md) · Decisions: [OPEN_QUESTIONS](../tracking/OPEN_QUESTIONS.md), [DECISION_LOG](../tracking/DECISION_LOG.md), [RISKS](../tracking/RISKS.md).

Epistemic labels used throughout: **Verified** (observed in a repository or public endpoint), **Assumption** (A-xx, provisional), **Decision** (made by the owner), **Open** (D-xx, needs owner approval). Confidence labels follow [High / Medium / Low].

---

## 1. Executive Summary

Garasi Perkasa OS is a single admin-operated system for a vehicle rental business. It joins four modules in one product: **Website Management (CMS)**, **Rental Operations**, **Finance OS**, and **Marketing Analytics**. The owner must be able to change website content, vehicles, prices and rules, run bookings, see money, and see marketing performance without asking a developer for routine changes.

It is a **separate application with separate data and a separate finance ledger** from Perkasa Motors (vehicle trading). The two businesses sit in one ecosystem ("Perkasa OS") but share no write tables; any future cross-business view is a read-only aggregate.

Recommended architecture ([details](../architecture/SYSTEM_ARCHITECTURE.md)): a lightweight React/TypeScript application on Netlify backed by its own Supabase project (Postgres with row-level security, Auth, Storage, Edge Functions). The public landing page renders from a **published content snapshot** read at runtime, so publishing needs no frontend redeploy. All hard rules (no double-booking, immutable ledger, price calculation, permissions) live in the database and server functions, not in the UI.

Effort for P0 plus P1 scope (Phases 1 to 7) is estimated at **about 264 to 387 development days** for one AI-assisted developer, excluding owner decisions and external approvals (confidence Low-Medium; basis in the [roadmap](../roadmap/DEVELOPMENT_ROADMAP.md#estimation-basis)). A staged launch is possible (D-23).

The owner must approve this PRD and the roadmap before any development starts.

## 2. Business Background

Perkasa operates two businesses: **Perkasa Motors** (vehicle trading) and **Garasi Perkasa** (car rental). Perkasa Motors already runs a public website and an admin called "Perkasa Operating System", plus a finance project of its own. Garasi Perkasa is a new line that needs its own operations, data and finance.

What exists today is summarized here and fully itemized in [Appendix A](#appendix-a--discovery-findings). The most decision-relevant facts:

- The `prakorso/perkasarental` repository contains **documentation only**; no application code, schema, CI or infrastructure.
- `perkasamotors.id` is a **Next.js application on Netlify** whose admin (`/admin`) requires login. Its authenticated pages were not accessible and have **not** been inspected.
- `prakorso/financeperkasamotors` is a **different, older codebase** (single-file vanilla JavaScript, Supabase SQL phases, Apps Script legacy), unrelated technically to the Next.js app. It holds trading-specific finance logic and recently went through a security lockdown.
- The Rumah123 "LPWA" landing-page builder is a **React + Vite single-page app with Supabase** and was used only as a pattern for a lightweight CMS.

## 3. Product Vision

One operating system through which the owner runs the entire rental business: website, fleet, prices, bookings, money and marketing, with developers building the platform and the owner operating it day to day. Full statement and positioning: [PRODUCT_VISION](PRODUCT_VISION.md).

## 4. Business Objectives

Targets below are proposals to be confirmed with the owner; **no baseline data exists yet**, so none is claimed as a forecast.

| # | Objective | Measure (proposed) |
|---|---|---|
| O1 | Owner changes content, prices and rules without developer help | Share of routine changes made by the owner without a deployment; target: all P0 content and pricing changes |
| O2 | Increase booking conversion from website and WhatsApp | Visitor to lead and lead to confirmed rates, tracked per channel |
| O3 | Eliminate double bookings | 0 overlapping confirmed bookings (enforced by database) |
| O4 | Know profit per vehicle and per period | Vehicle profitability and P&L reconcile to the ledger |
| O5 | Know which marketing channel produces bookings | Confirmed bookings and attributed-coverage % by channel |
| O6 | Protect customer and financial data | RLS test suite green; no exposed private object |
| O7 | Keep operating cost low | Monthly infrastructure cost within the plan agreed in D-15 |

## 5. Target Users and Personas

| Persona | Needs | Primary modules |
|---|---|---|
| **Owner** (business owner, final authority) | Whole-business visibility, controls pricing, content and access, approves exceptions | All |
| **Operations staff** | Handle requests, holds, confirmations, handovers, returns, maintenance | Rental Operations |
| **Finance admin** | Record payments, deposits, expenses; produce reports; reconcile | Finance OS |
| **Marketing / content staff** | Edit website, promotions, see channel performance | Website, Marketing |
| **Renter (customer)** | Quickly see cars and prices, ask or book from a phone, usually via WhatsApp; has no account | Public website |
| **Developer / AI coding agent** | Clear requirements, extensible registry, safe migrations | Platform |

Indirect: **drivers** (with-driver service) are not system users in MVP.

## 6. User Problems

1. The owner depends on a developer for price, content and banner changes.
2. Availability and bookings are tracked in chats; double-booking and missed requests are possible.
3. Money is hard to attribute to a car or booking; **customer deposits risk being counted as income**.
4. Marketing spend cannot be tied to bookings because many conversions end in WhatsApp.
5. Rental and trading finances must not mix.
6. Customer personal data and documents need controlled handling.

## 7. Product Scope

In scope, grouped by module (itemized in the [register](SCOPE_AND_REQUIREMENTS.md)):

- **Website/CMS:** one-page landing with registry-based sections, drag-and-drop and URL images, preview, publish, rollback, SEO, contact and WhatsApp CTAs, vehicle catalog, detail modal, promotions, booking form.
- **Rental operations:** physical vehicle records, services (self-drive, with-driver), dynamic pricing with duration tiers, availability calendar, maintenance blocks, booking requests, temporary holds, confirmation, cancellation, customers, handover and return, ops overview.
- **Finance OS:** immutable double-entry ledger, chart of accounts, revenue, expenses, deposits as liabilities, payments with verification, cash and bank, payables, capex, P&L, cash flow, vehicle profitability and operating cost, utilization, audit trail.
- **Marketing analytics:** GA4, GTM, Meta Pixel, UTM and click-ID capture, first-party event store, leads with codes, attribution snapshots, server-side conversions (P1), dashboard with honest definitions.
- **Integrated dashboard** with a metrics dictionary.
- **Platform:** auth, roles, audit, settings, CI, migrations, observability.

**MVP pricing scope (recommendation, D-21):** P0 = per-vehicle per-service base price plus duration tiers; P1 = delivery charge, overtime; P2 = weekday/weekend, special dates, promo codes; P3 = partner revenue share.

## 8. Out of Scope

Marketplace features; customer accounts or logins; **online payment gateway** (payments are recorded and verified manually in MVP); full AI chatbot; mobile application; shared finance, shared tables or shared credentials with Perkasa Motors; SSO with Perkasa Motors (P3, D-16); WhatsApp Business API automation (P2, D-11); customer identity-document upload online (P2, D-10); multi-language UI (D-20).

## 9. Product Principles

1. **Operating system, not a website.** Four modules, one data model, one dashboard.
2. **Owner-operable.** Anything routine is configuration, not code.
3. **Server decides.** Prices, availability, permissions and ledger rules are enforced in the database; the browser is never trusted.
4. **Requests are not reservations.** Only holds and confirmed bookings block dates.
5. **Deposits are liabilities.** Never revenue unless explicitly converted with a reason.
6. **Traceable money.** Every ledger line links to its source (booking, vehicle, activity).
7. **No undefined metrics.** A dashboard number needs a definition and a source, or it is not shown.
8. **Honest attribution.** Show coverage and limitations; never present unreliable attribution as accurate.
9. **Isolation by design.** No shared writes with Perkasa Motors; cross-business views are read-only aggregates.
10. **Lightweight.** Prefer the simplest mechanism that meets the requirement; no unnecessary infrastructure.

## 10. Information Architecture

**Public site** (single page, anchored sections; order and presence owner-controlled): Hero · Vehicle catalog (opens detail modal; booking form inside) · Promotions · Benefits · How it works · FAQ · Contact and location · Footer. Deep link `#vehicle=<slug>` opens a modal.

**Admin** (sidebar; business selector at the top of the sidebar; structure follows the Perkasa OS pattern once references are supplied, D-19):

```text
[ Business selector ▾ ]  Garasi Perkasa (current) · Perkasa Motors Trading (link-out)
Dashboard                 integrated overview
Website                   Pages & sections · Promotions · Media library · SEO & contact
Rental                    Bookings (Requests · Holds · Confirmed · Active · History) · Calendar ·
                          Vehicles · Pricing & services · Customers · Maintenance · Rental rules
Finance                   Dashboard · Transactions · Payments · Deposits · Expenses · Payables ·
                          Cash & bank · Reports (P&L, cash flow, vehicle profitability) · Chart of accounts
Marketing                 Overview · Channels · Campaigns · Leads · Ad spend · Tracking QA
Settings                  Business · Users & roles · Audit log
```

Each item is visible only if the role holds the permission ([section 14](#14-user-roles-and-permissions)).

## 11. System Modules

| Module | Responsibility | Primary data |
|---|---|---|
| **A. Website Management** | Template-based modular CMS: owner edits content and section composition within developer-provided section types; preview and publish without redeploy | pages, sections, publications, media, promotions |
| **B. Rental Operations** | Fleet, services, pricing, availability, bookings, customers, handover and return | vehicles, prices, blocks, bookings, customers |
| **C. Finance OS** | Separate ledger for rental; money traceable to booking and vehicle | ledger accounts, journal entries and lines, payments, expenses |
| **D. Marketing Analytics** | Measure traffic, leads, conversion, channels, and (where reliable) revenue by source | sessions, events, leads, ad spend |
| **E. Platform** | Auth, roles, settings, audit, events, CI, migrations | staff, settings, audit log |

**Module data flow** (one chain, traceable end to end where consent and data allow):

```mermaid
flowchart LR
  V[Visitor session<br/>UTM, click IDs] --> VV[Vehicle view]
  VV --> L[Lead<br/>form or WhatsApp click, lead code]
  L --> B[Booking request]
  B --> H{Hold?}
  H --> C[Confirmed booking]
  C --> P[Payment recorded and verified]
  P --> J[Ledger entries<br/>deposit liability or prepayment]
  C --> R[Handover → Return]
  R --> REV[Revenue recognised]
  J --> REP[Reports: P&L, cash flow, vehicle profitability]
  REV --> REP
  V -. attribution snapshot .-> L
  L -. copied to .-> B
  REV --> MK[Revenue by source<br/>with coverage %]
```

### 11.1 Integrated dashboard and metrics dictionary

Dashboard tiles must read only from metrics below (implemented as named database views; DASH-002). A metric not in this table must not appear.

| Metric | Definition | Source | Notes and limits |
|---|---|---|---|
| Total revenue | Sum of posted revenue-account lines in the period, excluding deposits and prepayments not yet recognised | Ledger | Basis per D-18 (default: recognised at return) |
| Total expenses | Operating expense-account lines in the period; excludes capital expenditure | Ledger | |
| Profit | Total revenue minus total expenses (operating profit) | Ledger | Excludes depreciation until FIN-027; excludes capex |
| Active bookings | Bookings in status `active` at the moment viewed | Bookings | Vehicle handed over, not yet returned |
| Upcoming bookings | Bookings in status `confirmed` with pickup in the next 7 days (range selectable) | Bookings | |
| Fleet availability | Active, published vehicles with no unreleased block overlapping now, divided by active vehicles | Blocks, vehicles | Shown as count and percent |
| Website traffic | Count of non-bot sessions and unique visitors measured by the first-party collector | Web events | **Undercounts** consent-denied visitors; differs from GA4 by design |
| Total inquiries | Leads created in the period (form submissions plus WhatsApp-click leads) | Leads | Clicks are intent, not confirmed conversations |
| Confirmed bookings | Bookings that entered `confirmed` in the period | Booking events | |
| Conversion rate (visit to lead) | Leads divided by sessions in the period | Leads, sessions | |
| Conversion rate (lead to booking) | Leads created in the period that reached `confirmed` (any later date) divided by leads created | Leads, bookings | Cohort-based; recent cohorts are incomplete |
| Channel performance | Sessions, leads, confirmed bookings per channel | Sessions, leads | Channel per classification rules (MKT-011) |
| Cost per lead / cost per booking | Ad spend divided by leads / confirmed bookings | Ad spend entries | **Hidden** unless spend exists for the period and channel |
| Revenue by source | Recognised revenue of bookings by first- or last-touch channel | Bookings, ledger | Shown with attributed-coverage %; unattributed listed explicitly |
| Vehicle utilization | Rented days (active plus returned booking days overlapping the period) divided by available days (calendar days minus maintenance and owner-use days) per vehicle | Blocks, bookings | Definition to be confirmed in D-04 |
| Vehicle profitability | Revenue minus direct costs (maintenance, fuel, insurance, tax, cleaning, driver cost where tagged) per vehicle | Ledger | Capex excluded; ROI shown separately |
| Deposit liability | Balance of the customer-deposits liability account | Ledger | Never revenue |

## 12. Detailed Functional Requirements

The complete requirement catalogue (**148 requirements**: P0 95, P1 37, P2 12, P3 4) with ID, description, business rationale, priority, dependencies, acceptance criteria and phase is the [Scope and Requirements Register](SCOPE_AND_REQUIREMENTS.md). Authoritative **rules** that those requirements implement are defined once in this PRD:

| Topic | Authoritative section |
|---|---|
| Roles and permissions | [14](#14-user-roles-and-permissions) |
| Booking states, holds, availability, pricing, publishing, lead flow | [16](#16-core-business-workflows) |
| Entities, retention, metrics | [11.1](#111-integrated-dashboard-and-metrics-dictionary), [17](#17-data-requirements) |
| Tracking events and attribution | [19](#19-marketing-analytics-and-event-tracking-plan) |
| Finance posting rules and reports | [20](#20-finance-requirements) |

Requirement ID prefixes: AUTH, PLAT, WEB, RENT, FIN, MKT, DASH, INT, NFR, SEC.

## 13. Non-Functional Requirements

Itemized as NFR-xxx and SEC-xxx in the register. Summary:

- **Performance:** public page mobile-first with budgets measured in spike S-1 and enforced in CI (NFR-001). Initial targets to validate: LCP at or below 2.5 s and CLS below 0.1 on a mid-range phone over 4G (Low confidence until measured).
- **Accessibility:** WCAG 2.1 AA for core public flows (NFR-002).
- **Compatibility:** latest two versions of major browsers plus Instagram/Facebook in-app browsers and Samsung Internet (NFR-003).
- **Admin usability on phone/tablet** for operations screens (NFR-004).
- **Localization:** Indonesian UI, IDR, WIB timezone (NFR-005).
- **Resilience:** backups, restore drill, RPO of at most 24 h (NFR-006; plan-dependent, D-15).
- **Maintainability:** migrations only; typed code; registry-based extensibility; CI gates.
- **Scale assumptions (A-12):** up to roughly 100 vehicles, a few hundred bookings per month, tens of thousands of monthly visits.

## 14. User Roles and Permissions

**Proposed role structure (D-01 open).** Permissions are checked in the database. R = read, W = create/update, A = approve or verify, X = delete or reverse (where allowed), — = none. Owner can do everything not marked immutable.

| Area | Owner | Manager | Operations | Finance | Marketing |
|---|---|---|---|---|---|
| Website pages, sections, media, promotions | RWX | RWX | R | — | RWX |
| Publish / rollback | A | A | — | — | A |
| Vehicles, services, prices | RWX | RWX | R (W on status) | R | R |
| Rental rules, settings | RW | RW | R | — | — |
| Bookings, holds, calendar, maintenance | RWX | RWX | RW (A confirm) | R | R (no PII) |
| Customers (PII) | RWX | RW | RW | R | — |
| Handover and return | RW | RW | RW | R | — |
| Payments (record) | RW | RW | RW | RWA | — |
| Payment verification, deposit settlement | A | A | — | A | — |
| Ledger, expenses, payables, cash and bank | R (A reverse) | R | — | RWA | — |
| Reports and finance dashboard | R | R | — | R | — |
| Period lock | A | — | — | A | — |
| Marketing dashboard, ad spend | R | R | — | R (W spend) | RW |
| Leads (contact details) | R | RW | RW | — | R (no PII) |
| Users and roles, audit log | RW | — | — | R (finance audit only) | — |
| Audit log rows | R only, nobody can edit or delete | | | | |
| Ledger entries | Immutable for every role; corrections by reversal | | | | |

Notes: the **owner** role is protected (AUTH-007). "No PII" means contact fields are excluded by view. Final matrix needs owner approval (D-01).

## 15. User Journeys

Full narratives with steps and failure paths: [USER_JOURNEYS](USER_JOURNEYS.md). Index: (J1) renter requests a booking from a phone; (J2) renter contacts via WhatsApp and staff convert the lead; (J3) staff place a hold and confirm; (J4) handover and return with deposit settlement; (J5) owner changes a price and a banner and publishes; (J6) owner reviews profit per vehicle; (J7) owner reviews channel performance; (J8) admin loses access, owner deactivates a user.

## 16. Core Business Workflows

### 16.1 Booking lifecycle (authoritative)

```mermaid
stateDiagram-v2
  [*] --> requested: public form or staff-created
  requested --> on_hold: staff places hold
  requested --> confirmed: staff confirms directly
  requested --> rejected: staff rejects
  on_hold --> confirmed: staff confirms (hold converted)
  on_hold --> requested: hold expires or is released
  on_hold --> cancelled
  confirmed --> active: handover recorded
  confirmed --> cancelled
  active --> returned: return recorded
  returned --> closed: deposit settled and charges posted
  rejected --> [*]
  cancelled --> [*]
  closed --> [*]
```

All transitions run through one server function `transition_booking` (DB-checked); each writes `booking_events`. Direct status updates are not granted. Reschedule (RENT-034) is a transactional re-quote and re-check, not a status.

### 16.2 What blocks availability

| Thing | Blocks dates? | Mechanism |
|---|---|---|
| Booking in `requested` | **No** (Decision 7) | No block row. Many requests may overlap. |
| Booking in `on_hold` | **Yes, until hold expiry** (Decision 8) | Block row kind `hold` with `expires_at` |
| Booking `confirmed` or `active` | **Yes** | Block row kind `confirmed` |
| Maintenance or owner use | **Yes** | Block row without booking |
| `returned`, `closed`, `cancelled`, `rejected` | No | Block released |

**Overlap prevention:** a database exclusion constraint forbids two unreleased blocks overlapping on one vehicle (RENT-018). **Hold expiry:** lazy release inside every function that creates or confirms a block, plus a scheduled sweep (RENT-015); the constraint cannot reference time, so expiry is a release, not a predicate. **Pending requests overlapping a new confirmation** are flagged in admin, not auto-rejected (staff decide).

### 16.3 Hold rules (defaults are assumptions, D-05)

Placed by staff only; default duration 24 h (A-04), maximum 72 h including extensions (A-05); expiry returns the booking to `requested` and notifies staff in-app; a hold cannot be placed or confirmed over another unreleased block.

### 16.4 Rental period (D-04 open)

The engine is **rule-driven** (RENT-023): `day_rule` is either calendar-day or 24-hour block counted from pickup time, with configurable minimum and maximum duration, buffer between rentals and optional grace period. Blocks are stored as **time ranges** so either rule works without migration. Default assumption A-03: 24-hour blocks in WIB, buffer 0. Prices are quoted per rental day as defined by the active rule.

### 16.5 Pricing and quote (authoritative)

1. **Configuration:** services (`self_drive`, `with_driver`, extensible) are enabled per vehicle; each enabled service has an effective-dated base price per day and optional duration tiers. A vehicle may offer only with-driver.
2. **Quote** (`quote_booking` server function, RENT-008) inputs: vehicle, service, start, end, options (delivery, etc.). Output: itemized lines (base days × rate or tier, driver component if configured separately, delivery, overtime placeholder, discounts when present), total, deposit amount. IDR integers only.
3. **Never trust the client:** the modal, form and admin display server quotes; submission recomputes.
4. **Snapshot:** the quote lines and rule versions are stored on the booking; later price edits do not change it. Staff may override a total with a recorded, audited reason (RENT-009).
5. **Phasing:** P0 base and tiers; P1 delivery and overtime; P2 weekday/weekend, special dates, promo codes (D-21). Illustrative prices in conversations (for example a Stargazer) are examples, not approved prices.

### 16.6 Publish workflow (WEB)

Editing writes **draft** sections. Preview renders the draft with the public components inside the authenticated admin. **Publish** compiles an immutable snapshot (JSON of sections plus SEO plus settings) as a new version and marks it live; the public site reads the live snapshot at request time through an edge function with short cache, so changes appear within about 60 seconds without frontend deployment (WEB-011, WEB-016). **Rollback** re-points live to an earlier version. Vehicle data is read live from public views (not duplicated into snapshots), so unpublishing a vehicle takes effect without republishing the page.

### 16.7 Lead to booking (MKT/RENT)

Every WhatsApp click and form submission creates a **lead** with a lead code and an attribution snapshot (first-touch and last-touch UTM, click IDs, landing page, session). The WhatsApp message is prefilled with the code. Staff convert a lead into a booking (or create a booking manually), carrying attribution. Conversations that never carry a code remain unattributed and are reported as such.

### 16.8 Payment and deposit flow (FIN, D-06, D-07, D-18)

Customer pays by bank transfer (assumed, D-07) and sends proof via WhatsApp; staff record the payment with proof; finance verifies; only verified payments post to cash. Deposit and prepayment are **liabilities** until the rental is returned and settled; at settlement the deposit is refunded, partially deducted for damage, or (per policy) forfeited, each with its own posting. Transaction mapping: [section 20.2](#202-transaction-mapping).

## 17. Data Requirements

Entities (columns and constraints in [DATA_ARCHITECTURE](../architecture/DATA_ARCHITECTURE.md)): staff, roles, settings, audit log; pages, sections, publications, media, promotions; vehicles, vehicle images, service types, vehicle services, prices and tiers, blocks; leads, bookings, booking events, customers, handover and return records; ledger accounts, journal entries and lines, payments, expenses, bills, capex, bank statements; sessions, events, ad spend, channel rules.

Data rules: separate Supabase project (no shared tables); UUID keys; IDR as integers; time stored as `timestamptz`, displayed in WIB; PII classified and retained per [SECURITY_ARCHITECTURE](../architecture/SECURITY_ARCHITECTURE.md#4-data-classification-and-retention); raw analytics events retained 90 days (A-09), aggregates retained; ledger and audit append-only.

## 18. Integration Requirements

Summary; details and sequence in [INTEGRATION_ARCHITECTURE](../architecture/INTEGRATION_ARCHITECTURE.md).

| Integration | Purpose | Priority | Dependency |
|---|---|---|---|
| Supabase (Postgres, Auth, Storage, Edge Functions, scheduled jobs) | Backend | P0 | D-15 |
| Netlify (static hosting, edge function, previews) | Hosting | P0 | D-02 |
| Cloudflare Turnstile | Anti-spam on public writes | P0 | account |
| Google Tag Manager, GA4 | Web analytics | P0 | D-14 |
| Meta Pixel | Ad measurement | P0 | D-14 |
| Meta Conversions API, GA4 Measurement Protocol | Server-side conversions | P1 | D-14, D-13 |
| WhatsApp click-to-chat templates | Customer messaging | P1 | none |
| Email provider | Staff notification | P1 | provider choice |
| WhatsApp Business API | Automation | P2 | D-11 |
| Google Calendar (ICS feed first) | Fleet calendar | P2 | D-12 |
| Ad platform APIs, Search Console | Spend and query import | P2 | accounts, approvals |
| Consolidated reporting API, SSO | Cross-business | P3 | D-16, D-17 |

## 19. Marketing Analytics and Event Tracking Plan

### 19.1 Principles

Events are defined once (typed taxonomy module, MKT-005); unknown names or properties are rejected. No PII in any event: **no names, phone numbers, emails**. Every client event carries an `event_id` (UUID) shared across GA4, Meta and first-party for deduplication. All marketing and analytics storage waits for consent (MKT-006).

### 19.2 Events

| Event (first-party name) | Trigger | Key properties | GA4 | Meta | Side |
|---|---|---|---|---|---|
| `session_start` | First page view of a session | `landing_path`, `referrer_host`, `utm_*`, `gclid`/`fbclid`/`gbraid`/`wbraid` present flags, `device_class` | auto `session_start` | `PageView` | client |
| `vehicle_view` | Detail modal opened | `vehicle_slug`, `category`, `services_available`, `min_price` | `view_item` | `ViewContent` | client |
| `quote_view` | Price shown for chosen service and dates | `vehicle_slug`, `service_type`, `days`, `quote_total`, `currency` | `quote_view` (custom) | — | client |
| `whatsapp_click` | CTA clicked | `placement` (hero, modal, floating, footer), `vehicle_slug`?, `lead_code` | `whatsapp_click` | `Contact` | client plus lead row |
| `phone_click` | Phone link clicked | `placement` | `phone_click` | `Contact` | client |
| `booking_form_start` | First interaction with the booking form | `vehicle_slug`, `service_type` | `begin_checkout` | `InitiateCheckout` | client |
| `booking_request_submit` | Request accepted by server | `lead_code`, `booking_ref`, `vehicle_slug`, `service_type`, `days`, `estimated_value` | `generate_lead` | `Lead` | client plus server |
| `booking_confirmed` | Staff confirm (status change) | `booking_ref`, `value`, `service_type` | `booking_confirmed` (MP) | custom `BookingConfirmed` (CAPI) | server only (P1) |
| `payment_verified` | Finance verifies a payment | `booking_ref`, `value` (rental portion, deposit excluded), `currency` | `purchase` (MP) | `Purchase` (CAPI) | server only (P1) |
| `booking_cancelled` | Booking cancelled | `booking_ref`, `reason_code` | — | — | internal only |

Common properties on every event: `event_id`, `session_id`, `visitor_id` (first-party cookie, consent-gated), `page_path`, `timestamp`, `consent_state`, `schema_version`. Page-level `page_view` is automatic in GA4 and Meta.

### 19.3 Channels and classification (editable, MKT-011)

Google Ads (gclid/gbraid/wbraid or `utm_medium=cpc` with Google source), Meta Ads (fbclid or paid-social UTMs), Google Organic (referrer is a Google search host without paid markers), Social (referrer is a social host without paid markers), Referral (any other referrer host), Direct (no referrer and no UTM), Other. Precedence: click IDs, then explicit UTM, then referrer. Rules are data, not code.

### 19.4 Attribution rules and limitations

- Models stored: **first-touch and last-touch** per lead and booking (A-08). Default reporting uses last non-direct touch; the choice is open (D-13).
- Revenue by source covers **only bookings with an attribution snapshot**; the dashboard shows the attributed share and lists unattributed revenue. **Attribution accuracy is not claimed.**
- Known limitations: WhatsApp conversations without a lead code, consent denial, ad blockers and browser tracking prevention (undercount sessions), cross-device journeys, in-app browsers dropping referrers, offline customers booking by phone, GA4 sampling and thresholding differences versus first-party counts, Meta CAPI match-quality depending on available identifiers (which we do not send as PII unless hashed and consented).
- Cost metrics need ad spend; MVP uses manual entry; API import is P2.

### 19.5 Required integrations and access (D-14)

GTM container, GA4 property with admin access, Meta Business account with Pixel ID and a CAPI access token (stored as an Edge Function secret only), Google Ads and Meta Ads account links (for later import), domain verification for Meta.

## 20. Finance Requirements

### 20.1 Principles

Separate ledger and chart of accounts for rental; **immutable double-entry** journal (corrections by reversal); every entry carries source references (`source_type`, `source_id`, optional `booking_id`, `vehicle_id`); deposits are liabilities; capex excluded from operating profit; no table, key or credential shared with Perkasa Motors, and a CI check enforces it (FIN-026).

### 20.2 Transaction mapping

Accounts named per the seed in [DATA_ARCHITECTURE §6](../architecture/DATA_ARCHITECTURE.md#6-chart-of-accounts-seed). Basis: default accrual-lite, revenue recognised at return (D-18).

| # | Business event | Debit | Credit | Tags |
|---|---|---|---|---|
| E1 | Deposit received | Bank/Cash | Customer deposits (liability) | booking |
| E2 | Rental payment received in advance | Bank/Cash | Customer prepayments (liability) | booking |
| E3 | Rental returned and closed | Customer prepayments (and Receivable for unpaid) | Rental revenue (self-drive); Driver fee revenue; Delivery revenue; Overtime revenue | booking, vehicle |
| E4 | Balance paid at or after return | Bank/Cash | Receivable | booking |
| E5 | Deposit refunded | Customer deposits | Bank/Cash | booking |
| E6 | Deposit deducted for damage | Customer deposits | Damage and other recoveries (income) | booking, vehicle |
| E7 | Deposit forfeited per policy | Customer deposits | Cancellation income | booking |
| E8 | Prepayment refunded on cancellation | Customer prepayments | Bank/Cash | booking |
| E9 | Expense paid | Expense account | Bank/Cash | vehicle?, booking?, maintenance? |
| E10 | Expense on credit; later payment | Expense account; then Accounts payable | Accounts payable; then Bank/Cash | same |
| E11 | Vehicle acquisition | Vehicles (fixed asset) | Bank/Cash, Accounts payable or Owner capital | vehicle |
| E12 | Transfer between cash/bank accounts | Destination account | Source account | — |
| E13 | Driver payout | Driver cost (expense) | Bank/Cash | booking, vehicle |

Open points requiring accountant or owner confirmation: driver fee treated as company revenue with driver cost as expense (A-10); VAT/income-tax treatment (D-18); partner vehicle splits (D-09).

### 20.3 Reports and screens

Dashboard, transactions with drill-down, payments, deposits, expenses, payables, cash and bank, P&L, cash flow, vehicle profitability, vehicle operating cost, utilization, audit trail, exports (register FIN-xxx). Reports are database views over ledger lines; none is computed in the browser.

### 20.4 Reconciliation and control

Trial balance must balance; P&L ties to trial balance; per-vehicle totals sum to company totals for tagged lines; bank reconciliation by manual matching (P1); period lock (P1).

## 21. Security and Privacy Requirements

Full plan: [SECURITY_ARCHITECTURE](../architecture/SECURITY_ARCHITECTURE.md). Non-negotiables:

1. Default-deny RLS on every table; anon limited to named public views and two functions; **automated RLS tests gate CI and release** (SEC-001).
2. Service-role key only inside Edge Functions; no secrets in the repository, frontend bundle or documentation (SEC-002).
3. Immutable audit log and ledger enforced by database triggers and grants, not by UI.
4. Private buckets with signed URLs for handover photos, receipts and any identity documents (SEC-003). **Default: identity documents are not collected online** (D-10).
5. Public write endpoints protected by Turnstile, throttling and idempotency (SEC-004).
6. Staff accounts invite-only; MFA for owner and finance (AUTH-005, plan permitting).
7. Privacy: consent for analytics cookies and for contact-data processing; retention and deletion procedure (SEC-006). **Indonesian personal-data law obligations need legal verification**; this PRD does not provide legal advice.
8. Because the admin bundle is publicly downloadable (as observed in the Rumah123 reference), no security relies on hiding code.

## 22. Technical Architecture

Summary: React + TypeScript SPA (public and admin entry points in one repo) on a new Netlify site; Netlify Edge Function injects the live published snapshot and SEO tags into the HTML; new Supabase project (Postgres, Auth, Storage, Edge Functions, scheduled jobs) holds all data and rules; separate dev and prod projects. Detailed diagrams, trade-offs, costs and ADRs: [SYSTEM_ARCHITECTURE](../architecture/SYSTEM_ARCHITECTURE.md). Stack choice is **recommended, not final**, pending spike S-1 and D-03 (fallback: Next.js with on-demand revalidation).

## 23. Dependencies

| Type | Dependency | Needed by |
|---|---|---|
| Owner decisions | D-01, D-02, D-03, D-19 before Phase 1; D-04 to D-08, D-21 before Phase 3; D-18 before Phase 4; D-13, D-14 before Phase 5 | see [OPEN_QUESTIONS](../tracking/OPEN_QUESTIONS.md) |
| Accounts and access | GitHub repo, Netlify, Supabase (dev, prod), Cloudflare, GTM, GA4, Meta, domain DNS, email provider | Phases 1, 2, 5 |
| Content and assets | Brand, copy, fleet specs and photos, terms, FAQ | Phases 2, 3 |
| References | Perkasa OS admin screenshots and design tokens (D-19) | Phase 1 |
| Professional input | Accountant review of CoA and tax; legal review of privacy text | Phases 4, 7 |

## 24. Assumptions

Provisional and **not** decisions. Each is flagged for owner review.

| ID | Assumption | Related |
|---|---|---|
| A-01 | One owner plus a few staff (under 10 admin users) | D-01 |
| A-02 | Fleet up to about 100 physical vehicles; each unit listed separately on the site | Decision 6 |
| A-03 | 24-hour rental blocks in WIB, buffer 0, until D-04 decided | D-04 |
| A-04 | Default hold 24 h | D-05 |
| A-05 | Maximum hold 72 h including extensions | D-05 |
| A-06 | Payments are manual bank transfers verified by staff; no gateway | D-07 |
| A-07 | Deposit is required for self-drive and refundable | D-06 |
| A-08 | First-touch and last-touch both stored; last non-direct reported by default | D-13 |
| A-09 | Raw analytics events retained 90 days | D-14, SEC-006 |
| A-10 | Driver fee is company revenue; driver paid as expense | D-08, D-18 |
| A-11 | Rental revenue recognised at return | D-18 |
| A-12 | Scale: a few hundred bookings per month and tens of thousands of visits per month | NFR |
| A-13 | UI is Indonesian only | D-20 |
| A-14 | Perkasa OS admin uses a design the team can replicate from screenshots | D-19 |
| A-15 | Estimates assume one AI-assisted developer with owner reviews available | roadmap |

## 25. Open Decisions

Full register with question, rationale, recommended default, impact and approval status: [OPEN_QUESTIONS](../tracking/OPEN_QUESTIONS.md). **23 decisions (D-01 to D-23)**; each has a recommended default so work can proceed on the default while approval is pending. Blocking for Phase 1: D-01, D-02, D-03, D-19.

## 26. Risks and Mitigations

Full register: [RISKS](../tracking/RISKS.md). Top risks: double booking (mitigated by database constraint and concurrency tests); RLS misconfiguration exposing customer data (CI gate); deposit mistaken for revenue (liability posting and tests); attribution overclaiming (coverage display); stack uncertainty (spike S-1); scope size (staged launch, phase gates); undecided business policies (rule-driven configuration); unseen Perkasa OS admin (D-19).

## 27. Phased Development Roadmap

Phases 0 to 8 with epics, tasks, tests and effort: [DEVELOPMENT_ROADMAP](../roadmap/DEVELOPMENT_ROADMAP.md). Adjustments to the owner's suggested order, with reasons: RA-1 to RA-5 in the roadmap.

| Phase | Name | Effort (days) |
|---|---|---|
| 0 | Product Discovery & Architecture Foundation | 5.5–9 |
| 1 | Core Platform Foundation | 29–45 |
| 2 | Website Management & CMS | 42–64 |
| 3 | Rental Operations | 73–104 |
| 4 | Finance Operating System | 55.5–78 |
| 5 | Marketing Analytics & Tracking | 24–36 |
| 6 | Integration & Operational Automation | 17–26 |
| 7 | QA, UAT & Production Launch | 23–34 |
| 8 | Post-Launch Optimization | 35–54 (P2/P3 backlog, unscheduled) |
| **1–7** | **Total to launch** | **263.5–387** |

## 28. Detailed Milestones

M0 PRD approved · M1 foundation live (auth, shell, CI, RLS suite) · M2 owner-managed website published (non-vehicle sections) · M3 booking-request site live with fleet, pricing, availability, holds, handover and return · M4 Finance OS usable · M5 marketing analytics and attribution · M6 integrated dashboard and workflows · M7 production launch · M8 first optimization cycle. Exit criteria per milestone are in each phase file. **No delivery dates are given**; sequencing depends on owner decisions and external approvals.

## 29. Acceptance Criteria

Per requirement: in the [register](SCOPE_AND_REQUIREMENTS.md). Cross-cutting acceptance, per-phase gates and the common Definition of Done: [ACCEPTANCE_CRITERIA](ACCEPTANCE_CRITERIA.md).

## 30. QA and UAT Strategy

Testing is continuous per epic (tests are listed per epic in the phase files and mapped in the traceability matrix); Phase 7 verifies and hardens. Layers: SQL tests (constraints, functions, RLS matrix, concurrency), unit tests (pricing, state machine, event taxonomy), integration tests (Edge Functions), end-to-end (Playwright booking journey, publish journey), performance and accessibility (Lighthouse, axe), analytics validation (GA4 DebugView, Meta diagnostics, first-party QA panel), finance reconciliation (seeded dataset against independent SQL), backup restore drill. **UAT:** owner runs seeded scenarios (J1 to J8), signs per scenario; defects are rated and only critical and high block launch.

## 31. Production Launch Checklist

- All P0 acceptance criteria pass; RLS suite green; no open critical or high defects.
- Production Supabase and Netlify configured per D-15; secrets only in platform stores; `.env` not committed.
- Backups enabled and a restore drill completed; alerts configured.
- Domain, HTTPS, security headers, robots and sitemap verified; analytics and consent verified live.
- Owner and staff accounts created; MFA for owner and finance; default passwords none.
- Seed data removed from production; real fleet loaded; prices approved by owner.
- Privacy text and terms reviewed; contact numbers confirmed.
- Rollback plan documented; hypercare owner and channel agreed.

## 32. Post-Launch Roadmap

Phase 8: stabilization; conversion optimization from funnel data; P2 items (weekday/weekend and special-date pricing, promo codes, WhatsApp automation, calendar feed, ad-spend API imports, driver management, partner vehicles, identity documents); P3 items (consolidated reporting API, SSO, tax treatment). Each item is re-validated against current need before it is scheduled.

## 33. Success Metrics and KPIs

Defined by the [metrics dictionary](#111-integrated-dashboard-and-metrics-dictionary). Initial KPI set, with targets to be set only after 30 days of production data:

| KPI | Definition | Why |
|---|---|---|
| Visit-to-lead rate | Leads divided by sessions | Website effectiveness |
| Lead-to-booking rate | Confirmed bookings divided by leads (cohort) | Sales effectiveness |
| Time to first response | Request created to first staff transition | Service quality |
| Fleet utilization | Per dictionary | Asset productivity |
| Vehicle profitability and ROI | Per dictionary | Fleet decisions |
| Cost per booking (by channel) | Spend divided by confirmed bookings | Marketing efficiency |
| Double bookings | Count of overlapping confirmed bookings | Must be 0 |
| Owner-independent changes | Routine changes made without a developer | Core promise |

---

## Appendix A — Discovery Findings

Separation required by the discovery brief: **A** Verified facts, **B** Existing implementation, **C** Product requirements, **D** Assumptions, **E** Open decisions. Observations were made read-only on 2026-12-15 from public endpoints and repositories attached to this session. Nothing was authenticated, modified or deployed. No secrets are reproduced here.

### A. Verified facts

| # | Fact | Source |
|---|---|---|
| A1 | `prakorso/perkasarental` is **public**; before this work it had one branch (`claude/amazing-hamilton-95ao8m`, the default) containing two documentation commits and no application code, schema, CI, Netlify or Supabase configuration; no pull requests. | GitHub API, git log |
| A2 | `prakorso/financeperkasamotors` is **private**, default branch `main`; the clone available to this session is shallow (one visible commit dated 2026-10-04, "security: disable legacy partner access"), so **full history was not inspected**. | git |
| A3 | Its application is a single `index.html` of about 377 KB (vanilla JavaScript with `supabase-js` and Chart.js), with a PWA manifest and service worker, a Google Apps Script legacy backend (`apps-script/Code.gs`), and about 40 Supabase SQL files (`schema.sql` through `phase24_*`). | repo files |
| A4 | The client calls database functions with `pm_` and `fn_` prefixes (login, settlement, payroll, debt, capital, reserve, partner policy, P&L, cash flow) and reads units, funding, cost, capital, debt and payroll tables. The domain is **vehicle trading finance**, centred on units, capital, partners and settlement. | static scan |
| A5 | A documented "Phase 0A" security lockdown (evidence file in `docs/security/`) reports that public and generic-authenticated access to finance data was revoked, RLS enabled on all tables, permissive policies dropped, and function execution revoked; financial access is described as **closed until a Phase 0B authorization layer** exists. It also reports a function body with a hard-coded fallback credential (not modified by that phase). The repository's own `index.html` calls functions now revoked from the public roles, so it **probably cannot function with the public key** (inference, Medium confidence; not tested). | repo docs |
| A6 | That repository has a GitHub Pages workflow that uploads the **repository root** and a `netlify.toml`. If Pages is enabled the SQL files, security evidence and a strategy `.docx` could be publicly served. **This needs verification by the owner; it is outside this task and was not changed.** | workflow file |
| A7 | Its `supabase/SETUP.md` describes an `accounts` table storing usernames and passwords with a placeholder admin password in a seed example. This is a legacy pattern **not to be reused**. | repo docs |
| A8 | `Perkasa_AI_Operating_Model_v1.docx` (in that repo) defines a locked organization of one Business Head and four functional agents (Finance, Operations, Marketing, Sales), with rules that **Supabase is business truth, GitHub is specification truth, LLM output is not business truth, and automation tools are plumbing**; it proposes a canonical data and event model. Only headings and a few sections were read. | docx text |
| A9 | `https://perkasamotors.id/` serves a **Next.js** application (build artefacts under `/_next/`, Turbopack runtime) hosted on Netlify, with public pages `/cars`, `/motorcycles`, `/sell`, `/privacy`. `robots.txt` disallows `/admin/`. | HTTP |
| A10 | `https://perkasamotors.id/admin` responds `307` to `/admin/login`. The login page is branded **"Perkasa Operating System" / "Masuk ke Perkasa OS"** with email and password fields, wrapped in an `admin-scope` styling container. A public Supabase storage bucket `site-assets` is referenced for site images. No analytics or ad-pixel code was found in the served home-page HTML (**other loading routes were not tested**). | HTTP |
| A11 | **Authenticated Perkasa OS pages were not accessible and were not inspected.** Sidebar, business selector, website, finance and marketing modules of that admin are therefore **unseen**. The earlier-mentioned "MKT Dashboard" screenshot was never received. | — |
| A12 | The Rumah123 "LPWA" reference (`lplgp.netlify.app`) is a React 19 + Vite + React Router 7 SPA hosted on Netlify, using Supabase directly from the browser (Auth, tables for pages, variants and sections with JSON content, RPC for admin checks and analytics, Storage client present), a lazy-loaded admin chunk, an image upload plus URL field, and WhatsApp as the conversion path. No source or source maps were available; findings come from the public bundle. | prior audit |
| A13 | The Perkasa Motors admin (Next.js) and the finance repo (vanilla JS) use **different Supabase projects** (different hosts observed). | HTTP, repo |

### B. Existing implementation

- **Garasi Perkasa:** documentation only (this repository). No features exist.
- **Perkasa Motors site and admin ("Perkasa OS"):** public marketplace-style website and a login-gated admin; modules not inspected.
- **Perkasa Motors finance (`financeperkasamotors`):** trading finance logic (units, funding, capital, debt, payroll, partner settlement, reserve) in SQL plus a single-file UI; locked down by Phase 0A.
- **Rumah123 LPWA:** landing-page CMS pattern, analytics RPC, preview and publish.
- **Reusable as patterns only:** Supabase-direct SPA with RLS and an `is_admin` check; lazy admin chunk; preview iframe; section registry concept; audit-log idea; the "no secrets in docs" evidence style of the Phase 0A document.
- **Not reusable:** trading finance schema and functions, password-table authentication, GitHub-Pages-root deployment, any shared Supabase project.

### C. Product requirements (from the owner)

Stated in the owner's briefs and decisions; see [DECISION_LOG](../tracking/DECISION_LOG.md) decisions 1 to 9 and the requirements register. In short: four integrated modules, template-based modular CMS, dynamic pricing without code changes, no auto-blocking by requests, separate finance, marketing analytics with honest attribution, isolation from Perkasa Motors, documentation first, approval before coding.

### D. Assumptions

See [section 24](#24-assumptions) (A-01 to A-15).

### E. Open decisions

See [OPEN_QUESTIONS](../tracking/OPEN_QUESTIONS.md) (D-01 to D-23).

## Appendix B — Glossary

**Block**: a time range during which a vehicle cannot be rented (hold, confirmed booking, maintenance). **Hold**: staff-placed temporary block with expiry. **Lead**: a recorded inquiry (form or WhatsApp click) with a code. **Snapshot / publication**: immutable compiled page content that the public site serves. **Section type**: a developer-defined content block the owner can place and edit. **Posting rule**: mapping from a business event to journal lines. **Capex**: capital expenditure (e.g., vehicle purchase), excluded from operating profit. **RLS**: Postgres row-level security. **Perkasa OS**: the ecosystem and the existing admin branded "Perkasa Operating System".
