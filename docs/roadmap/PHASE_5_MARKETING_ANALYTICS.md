# Phase 5 — Marketing Analytics & Tracking

Milestone **M5**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** Own first-party analytics, attribution to leads and bookings, server-side conversions and a marketing dashboard with honest metric definitions.

**Deliverable.** Measurable marketing performance and conversion reporting.

**Depends on.** Phases 2 and 3 (events, leads, bookings); D-13 and D-14.

**Owner decisions required.** D-13 attribution model, D-14 account access and consent policy.

**External dependencies.** Meta pixel and CAPI access token; GA4 property; ad spend data source.

**Technical uncertainties.** Browser tracking prevention and consent opt-outs will undercount; attribution coverage is measured, not assumed.

## Phase exit criteria

- Seeded dataset produces dashboard numbers equal to independent SQL checks.
- Revenue by source shows attributed coverage and lists unattributed revenue.
- Server-side events are deduplicated in GA4 and Meta diagnostics.

## EP-20 — First-party analytics and attribution

**Features:** Sessions and events store; Track function; Client integration; Channel classifier; Retention.

**User stories**

- As the owner, I want my own visitor and lead numbers so that I am not dependent on third-party dashboards.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-20.1 | Schema: sessions, events, ad spend, channel rules | MKT-004, MKT-011 | 2–3 |
| T-20.2 | track Edge Function: validation, bot filter, throttle, geo and device | MKT-004, MKT-016, MKT-020 | 3–4 |
| T-20.3 | Client session and visitor IDs, first-party event emission | MKT-004 | 2–3 |
| T-20.4 | Channel classifier and settings UI | MKT-011 | 2–3 |
| T-20.5 | Retention jobs | MKT-017 | 1–2 |
| | **Epic subtotal** | | **10–15** |

**Epic acceptance criteria**

- Bots and staff excluded
- Channel mapping matrix passes
- Raw events purged after retention

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-20-1 | Events persist; bots and staff excluded; throttled | MKT-004, MKT-016 |
| TC-20-2 | Channel mapping matrix | MKT-011 |
| TC-20-3 | Expired raw events purged; no raw IP stored | MKT-017 |
| TC-20-4 | Device and location breakdown with unknown handling | MKT-020 |

## EP-21 — Server-side conversions

**Features:** Meta CAPI and GA4 Measurement Protocol; Booking and payment event emission.

**User stories**

- As the marketer, I want confirmed bookings sent back to ad platforms so that campaigns optimize for real outcomes.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-21.1 | Meta CAPI and GA4 Measurement Protocol function with deduplication and consent | MKT-009 | 3–4 |
| T-21.2 | Emit conversion events on confirmation and payment | MKT-009 | 1–2 |
| | **Epic subtotal** | | **4–6** |

**Epic acceptance criteria**

- Events deduplicated
- Consent respected

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-21-1 | CAPI and Measurement Protocol events deduplicated and consent-aware | MKT-009 |

## EP-22 — Marketing dashboard

**Features:** Core dashboard; Spend and cost metrics; Revenue by source; Landing page and campaign tables; QA panel.

**User stories**

- As the owner, I want to see which channel produces confirmed bookings so that I spend where it works.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-22.1 | Marketing dashboard: visitors, leads, bookings, conversion, channels | MKT-010 | 4–5 |
| T-22.2 | Spend entry, cost per lead and per booking | MKT-012, MKT-013 | 2–3 |
| T-22.3 | Revenue by source with coverage | MKT-014 | 2–3 |
| T-22.4 | Landing page and campaign performance tables | MKT-015 | 1–2 |
| T-22.5 | Tracking QA panel | MKT-018 | 1–2 |
| | **Epic subtotal** | | **10–15** |

**Epic acceptance criteria**

- No metric displayed without definition and source
- Unavailable metrics show not available, never zero

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-22-1 | Dashboard numbers equal independent SQL on seeded dataset | MKT-010, MKT-015 |
| TC-22-2 | Cost metrics hidden without spend; never zero | MKT-012, MKT-013 |
| TC-22-3 | Revenue by source shows coverage and unattributed list | MKT-014 |
| TC-22-4 | QA panel shows recent events and errors | MKT-018 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-20 | First-party analytics and attribution | 10–15 |
| EP-21 | Server-side conversions | 4–6 |
| EP-22 | Marketing dashboard | 10–15 |
| | **Phase total** | **24–36** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
