# Integration Architecture

Part of the [PRD](../product/PRD.md) (section 18). Status: **proposed**. Event names and attribution rules are defined once in [PRD section 19](../product/PRD.md#19-marketing-analytics-and-event-tracking-plan); this document describes how they are transported. No integration has been configured.

## 1. Integration map

```mermaid
flowchart LR
  subgraph Site["Public site (browser)"]
    C["Consent module"]
    DL["dataLayer + event taxonomy"]
    SDK["First-party SDK"]
  end
  subgraph Tags["Third parties (after consent)"]
    GTM["Google Tag Manager"] --> GA4["GA4"]
    GTM --> MP["Meta Pixel"]
  end
  subgraph Back["Supabase"]
    TR["track function"]
    SB["submit-booking function"]
    CV["conversions function"]
    NO["notify function"]
    DB[("Postgres")]
  end
  C --> DL --> GTM
  DL --> SDK --> TR --> DB
  SB --> DB
  DB -- "booking_confirmed, payment_verified" --> CV
  CV --> CAPI["Meta Conversions API"]
  CV --> GMP["GA4 Measurement Protocol"]
  DB --> NO --> EM["Email"]
  DB -. "templates" .-> WA["WhatsApp click-to-chat"]
  DB -. "read-only aggregate API (P3)" .-> POS["Perkasa OS consolidated reporting"]
```

## 2. Integration catalogue

| Integration | Direction | Purpose | Priority | Needs from owner | Failure behaviour |
|---|---|---|---|---|---|
| Supabase Auth, Postgres, Storage, Edge Functions | Core | Backend | P0 | Project(s), plan (D-15) | Cached snapshot; booking falls back to WhatsApp |
| Netlify | Core | Hosting, previews, edge function | P0 | Site, domain (D-02) | Static assets cached |
| Cloudflare Turnstile | Outbound verify | Spam protection on public writes | P0 | Site key and secret | If down, fail closed with WhatsApp fallback message |
| Google Tag Manager and GA4 | Browser | Web analytics, ad measurement | P0 | Container ID, GA4 property, admin access (D-14) | None; first-party store still works |
| Meta Pixel | Browser | Ad measurement | P0 | Pixel ID, domain verification (D-14) | None |
| Meta Conversions API | Server to Meta | Resilient conversions | P1 | Access token, Pixel ID | Retry with backoff; events keyed by `event_id` |
| GA4 Measurement Protocol | Server to Google | Server conversions | P1 | Measurement ID and API secret | Retry; deduplicated by client and event identifiers |
| WhatsApp click-to-chat | Outbound link | Customer contact, templates | P0 (CTA), P1 (templates) | Business number | n/a |
| Email provider | Server to provider | Staff notification | P1 | Provider and sender domain | In-app notification still raised |
| WhatsApp Business API | Server to provider | Automated notifications | P2 | Provider, approvals, cost acceptance (D-11) | Fallback to templates |
| Google Calendar (ICS feed first) | Server to calendar | Fleet bookings calendar | P2 | Priority (D-12) | n/a |
| Google Ads and Meta Ads APIs | Provider to server | Spend import | P2 | Developer token or app approval, access | Manual spend entry remains |
| Google Search Console | Provider to server | Organic queries | P2 | Verification | n/a |
| Perkasa OS consolidated reporting | Garasi to Perkasa OS | Read-only aggregates | P3 | Scope (D-17), security review | n/a |
| Perkasa Motors admin link | Link-out | Business selector | P0 | Target URL (D-19) | n/a |

## 3. Tracking transport

1. **Consent first** (MKT-006): no analytics storage, no GTM container, no first-party visitor ID until the visitor consents; denied state is remembered. Whether essential, cookieless first-party counting is acceptable without consent is a legal question (D-14).
2. **One taxonomy** (MKT-005): a typed module defines events and allowed properties. The same call emits a `dataLayer` push (for GTM) and a first-party event. Each carries one `event_id` for cross-system deduplication.
3. **Session and attribution:** on first page view the SDK stores UTM parameters and click IDs with first-touch and last-touch markers; they are attached to `session_start`, to leads and to the booking submission.
4. **First-party collector** (`track`): validates, drops bots and staff, stores sessions and events; no IP or PII.
5. **Server-side conversions** (P1): a database event (`booking_confirmed`, `payment_verified`) enqueues an outbound call to Meta CAPI and GA4 MP using the lead's stored identifiers (click IDs, client ID, `event_id`). Hashed contact data is sent **only** if the consent record and legal review allow it (D-14).
6. **Dashboards read first-party data**, never the GA4 or Meta APIs, so reports do not depend on external quotas or access; GA4 and Meta remain the ad-optimization and cross-check tools. Differences between systems are expected and documented.

## 4. Lead code and WhatsApp handoff

A WhatsApp click calls `track` and creates a lead with a short unique code; the outbound `wa.me` link carries a prefilled message containing the code, vehicle and dates. When staff open a WhatsApp conversation that contains a code, they convert the lead to a booking and attribution carries across. Conversations without a code are unattributed by design and reported as such (see PRD 19.4).

## 5. Notification workflow

- **P1 baseline (no provider):** in-app badges and a staff email on new request; admin generates click-to-chat message templates (confirmation, payment instructions, pickup reminder, return reminder) with variables filled from the booking.
- **P2:** WhatsApp Business API automation behind a provider adapter; messages are templates approved by the provider; opt-in captured at booking (D-11).
- Notifications never include sensitive details beyond reference, vehicle and date.

## 6. Payment verification workflow (INT-007)

`payments` rows are `recorded` by operations or finance with proof; a verification queue lists them; finance verifies or rejects; verification calls `post_event` (cash and liability postings) and may trigger the booking transition permitted by the payment policy (D-06, D-07); rejection notifies the recorder. No bank API or payment gateway is integrated in MVP.

## 7. Calendar integration (D-12, P2)

Initial scope is a **read-only ICS feed** per staff group listing confirmed and active bookings and maintenance blocks, with opaque titles (no PII). Two-way sync is not planned.

## 8. Consolidated reporting and the business selector (P3)

- **Business selector (MVP):** a component fed by static configuration; selecting Perkasa Motors navigates to its admin URL; no tokens or sessions cross.
- **Consolidated reporting (D-17):** if required, Garasi Perkasa exposes a **signed, read-only aggregate endpoint** (daily and monthly revenue, expenses, bookings, utilization by vehicle category) with no PII, consumed by Perkasa OS. Perkasa OS never writes to Garasi tables, and Garasi never writes to Perkasa tables. A shared identity (SSO) is a separate decision (D-16) with its own security review.

## 9. Integration quality rules

Every outbound call: timeout, retry with backoff, idempotency key, no PII in logs, secrets from the secret store, failures visible in the tracking QA panel or logs; every inbound webhook (if any is added later) verifies a signature and is idempotent.
