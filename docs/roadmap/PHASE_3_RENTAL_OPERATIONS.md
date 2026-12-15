# Phase 3 — Rental Operations

Milestone **M3**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** Fleet, pricing, availability, booking lifecycle with holds, customers, handover and return work end to end, and the public catalog, modal and booking form go live.

**Deliverable.** Operational rental management system plus a live booking-request website.

**Depends on.** Phase 2; D-04, D-05, D-06 (policy parts), D-08, D-21.

**Owner decisions required.** D-04 rental period, D-05 hold rules, D-06 cancellation and deposit policy, D-08 driver pricing, D-21 MVP pricing scope, D-09 ownership.

**External dependencies.** Fleet data and photos; Turnstile keys.

**Technical uncertainties.** Rental-day rule is undecided, so the engine is built rule-driven. Timezone and DST-free WIB handling must be proven by tests.

## Phase exit criteria

- Concurrency test: parallel confirmations for overlapping dates yield exactly one confirmed booking.
- A prospective customer can open a vehicle modal, see a server-quoted price, submit a request, and staff can hold, confirm, hand over, and receive the car back.
- Changing a price or rule in admin changes new quotes with no deployment and leaves existing bookings unchanged.

## EP-09 — Fleet and public vehicle catalog

**Features:** Vehicle records and statuses; Fleet admin; Vehicle images; Public catalog section; Vehicle detail modal.

**User stories**

- As the owner, I want each physical car recorded separately so that availability and costs are per car.
- As a visitor, I want to open a vehicle and see photos, specs and prices so that I can decide quickly.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-09.1 | Schema: vehicles, vehicle_images, enums, RLS, public views | RENT-001, RENT-002 | 2–3 |
| T-09.2 | Fleet admin: list, form, status, publish rules | RENT-001, RENT-002 | 3–4 |
| T-09.3 | Vehicle images UI: reorder, cover, alt text | RENT-003 | 2–3 |
| T-09.4 | Public catalog section and vehicle grid | WEB-007 | 2–3 |
| T-09.5 | Vehicle detail modal with deep link and accessibility | WEB-008 | 3–4 |
| | **Epic subtotal** | | **12–17** |

**Epic acceptance criteria**

- Plate unique, internal fields never public
- Unpublish removes the car from the site
- Modal accessible by keyboard and deep link

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-09-1 | Two identical models are two records; plate unique; internal fields absent from public API | RENT-001, RENT-002 |
| TC-09-2 | Unpublish removes car from catalog after refresh | WEB-007 |
| TC-09-3 | Modal opens by click and URL hash; keyboard operable | WEB-008 |
| TC-09-4 | Image reorder and cover persist | RENT-003 |

## EP-10 — Services and pricing engine

**Features:** Service types; Per-vehicle service enablement; Base prices and duration tiers; Quote engine; Price snapshot; Delivery and overtime configuration.

**User stories**

- As the owner, I want to set self-drive and with-driver prices per car so that I never ask a developer to change a price.
- As a visitor, I want the price to match my chosen service and dates so that there are no surprises.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-10.1 | Schema: service_types, vehicle_services, vehicle_prices, price_tiers | RENT-004, RENT-005, RENT-006, RENT-007 | 2–3 |
| T-10.2 | Pricing admin UI: services, base price, tiers, history | RENT-004, RENT-005, RENT-006, RENT-007 | 3–5 |
| T-10.3 | Quote engine function with golden-file tests | RENT-008 | 4–6 |
| T-10.4 | Price snapshot on booking and staff override with reason | RENT-009 | 1–2 |
| T-10.5 | Delivery fee and overtime rule configuration | RENT-027 | 2–3 |
| | **Epic subtotal** | | **12–19** |

**Epic acceptance criteria**

- Quote golden tests pass
- Edited prices do not alter existing bookings
- With-driver-only vehicles never show self-drive

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-10-1 | Tier boundary tests; overlapping or gapped tiers rejected | RENT-007 |
| TC-10-2 | Quote golden files for self-drive, with-driver, tiers, delivery | RENT-008, RENT-027 |
| TC-10-3 | With-driver-only vehicle never offers self-drive; no-service vehicle cannot publish | RENT-004, RENT-005 |
| TC-10-4 | Price edit does not change existing booking totals; override audited | RENT-006, RENT-009 |

## EP-11 — Availability, holds and maintenance

**Features:** Blocks ledger with exclusion constraint; Availability functions; Hold lifecycle; Maintenance blocks; Admin calendar.

**User stories**

- As staff, I want to place a temporary hold so that a promising customer's dates are protected briefly.
- As staff, I want to block a car for maintenance so that it cannot be booked.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-11.1 | vehicle_blocks schema, exclusion constraint, parallel-session tests | RENT-018 | 2–3 |
| T-11.2 | Availability functions: public busy ranges and admin detail | RENT-010 | 2–3 |
| T-11.3 | Maintenance and owner-use blocks UI | RENT-012 | 2–3 |
| T-11.4 | Hold functions: place, extend, release, lazy expiry, scheduled sweep | RENT-015 | 3–4 |
| T-11.5 | Admin availability calendar | RENT-011 | 4–6 |
| | **Epic subtotal** | | **13–19** |

**Epic acceptance criteria**

- Overlapping unreleased blocks are impossible
- Expired holds stop blocking immediately
- Pending requests never block

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-11-1 | Overlapping insert fails under 20 parallel sessions | RENT-018 |
| TC-11-2 | Public availability returns ranges only and matches blocks | RENT-010 |
| TC-11-3 | Hold expiry via sweep and via lazy release; extension capped | RENT-015 |
| TC-11-4 | Maintenance block overlapping a confirmed booking is rejected or resolved explicitly | RENT-012 |
| TC-11-5 | Calendar shows each block kind; pending requests shown non-blocking | RENT-011 |

## EP-12 — Booking intake and lifecycle

**Features:** Booking and event schema; State machine; Submit-booking function; Public booking form; Confirm, cancel, reject, reschedule; Booking admin; Leads and attribution.

**User stories**

- As a visitor, I want to request a booking in under a minute so that I do not need to write a long message.
- As staff, I want to confirm a booking only if the dates are still free so that I never double-book.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-12.1 | Schema: bookings, booking_events; transition_booking state machine | RENT-014 | 4–5 |
| T-12.2 | submit-booking Edge Function: validation, Turnstile, throttle, idempotency, server quote | RENT-013, SEC-004 | 3–4 |
| T-12.3 | Public booking form: date picker with busy ranges, estimate, confirmation, WhatsApp handoff | RENT-013 | 4–5 |
| T-12.4 | Confirm, cancel, reject and reschedule functions | RENT-016, RENT-034 | 3–4 |
| T-12.5 | Booking admin: list, filters, detail, timeline, notes | RENT-024 | 4–5 |
| T-12.6 | Leads: table, WhatsApp click recording, convert to booking, manual booking | RENT-025, MKT-007 | 3–4 |
| T-12.7 | Attribution snapshot copied to lead and booking | MKT-008 | 1–2 |
| | **Epic subtotal** | | **22–29** |

**Epic acceptance criteria**

- Requests never create blocks
- Only legal transitions succeed
- Duplicate submissions create one request
- Leads carry attribution

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-12-1 | Full transition matrix: legal pass, illegal fail | RENT-014 |
| TC-12-2 | Request creates no block; duplicate submit creates one request; spam throttled | RENT-013, SEC-004 |
| TC-12-3 | Parallel confirmations of overlapping dates give exactly one success | RENT-016 |
| TC-12-4 | Reschedule is atomic | RENT-034 |
| TC-12-5 | Booking list filters and detail content | RENT-024 |
| TC-12-6 | WhatsApp click creates one lead with code; lead converts keeping attribution | RENT-025, MKT-007, MKT-008 |

## EP-13 — Customers, handover and return

**Features:** Customer records; Private storage; Handover form; Return form.

**User stories**

- As staff, I want a handover checklist with photos so that vehicle condition is documented.
- As staff, I want overtime and damage recorded at return so that charges are consistent.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-13.1 | Customers schema, dedupe by phone, UI | RENT-019 | 2–3 |
| T-13.2 | Private storage bucket and signed URL helper with access logging | SEC-003 | 1–2 |
| T-13.3 | Handover form, photos, state transition | RENT-020 | 3–4 |
| T-13.4 | Return form, overtime calculation, damage lines | RENT-021, RENT-028 | 3–4 |
| | **Epic subtotal** | | **9–13** |

**Epic acceptance criteria**

- Customer deduplicated by phone
- Handover requires confirmed booking
- Photos reachable only by signed URL

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-13-1 | Repeat customer deduplicated by phone | RENT-019 |
| TC-13-2 | Direct object URL returns 403; signed URL expires | SEC-003 |
| TC-13-3 | Handover blocked unless confirmed and deposit rule met | RENT-020 |
| TC-13-4 | Late return computes overtime; damage stored as line items | RENT-021, RENT-028 |

## EP-14 — Rental rules and operations overview

**Features:** Rental rules settings; Operations overview.

**User stories**

- As the owner, I want to change rental-day, buffer and limits in settings so that policy changes need no developer.
- As staff, I want a daily overview so that I know what to do today.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-14.1 | Rental rules settings and engine integration (day rule, buffer, limits) | RENT-023, NFR-005 | 3–4 |
| T-14.2 | Operations overview dashboard | RENT-022 | 2–3 |
| | **Epic subtotal** | | **5–7** |

**Epic acceptance criteria**

- Both day rules behave per tests
- Overview counts equal list totals

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-14-1 | Both day rules, buffer and limits behave per specification | RENT-023, NFR-005 |
| TC-14-2 | Overview counts equal list totals | RENT-022 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-09 | Fleet and public vehicle catalog | 12–17 |
| EP-10 | Services and pricing engine | 12–19 |
| EP-11 | Availability, holds and maintenance | 13–19 |
| EP-12 | Booking intake and lifecycle | 22–29 |
| EP-13 | Customers, handover and return | 9–13 |
| EP-14 | Rental rules and operations overview | 5–7 |
| | **Phase total** | **73–104** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
