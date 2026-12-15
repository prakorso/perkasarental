# Phase 6 — Integration & Operational Automation

Milestone **M6**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** Integrated dashboard backed by a metrics dictionary, notifications, payment verification workflow and exports.

**Deliverable.** Integrated business workflow.

**Depends on.** Phases 3 to 5; D-11 notification provider; D-12 calendar priority.

**Owner decisions required.** D-11 WhatsApp provider, D-12 calendar, D-17 consolidated reporting scope.

**External dependencies.** Email provider; WhatsApp provider (if chosen).

**Technical uncertainties.** WhatsApp Business API approval time and per-conversation cost (verify before committing).

## Phase exit criteria

- Every dashboard tile maps to a dictionary entry and a documented view.
- End-to-end scenario visitor to lead to booking to payment to ledger to dashboard passes.

## EP-23 — Integrated dashboard and metrics dictionary

**Features:** Dictionary views; Integrated dashboard; Funnel.

**User stories**

- As the owner, I want one dashboard for revenue, cost, bookings, fleet and marketing so that I see the business at a glance.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-23.1 | Metrics dictionary views and date and timezone handling | DASH-002, DASH-004 | 3–4 |
| T-23.2 | Integrated dashboard UI | DASH-001 | 3–4 |
| T-23.3 | Funnel view | DASH-003 | 2–3 |
| | **Epic subtotal** | | **8–11** |

**Epic acceptance criteria**

- Each tile has a dictionary entry
- Same period shows same totals across modules

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-23-1 | Tile referencing an unregistered metric fails the test | DASH-001, DASH-002 |
| TC-23-2 | Same period same totals across modules | DASH-004 |
| TC-23-3 | Funnel counts reconcile; limitations text present | DASH-003 |

## EP-24 — Notifications, WhatsApp and payment workflow

**Features:** WhatsApp templates; Email notifications; In-app notifications; Payment verification queue; Exports; Domain events.

**User stories**

- As staff, I want to be alerted to new requests and unverified payments so that nothing waits unnoticed.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-24.1 | WhatsApp message templates in admin | INT-001 | 1–2 |
| T-24.2 | Staff email notification | INT-003 | 1–2 |
| T-24.3 | In-app notifications | PLAT-007 | 2–3 |
| T-24.4 | Payment verification queue workflow | INT-007 | 2–3 |
| T-24.5 | CSV exports | PLAT-008 | 1–2 |
| T-24.6 | Domain events outbox | PLAT-006 | 2–3 |
| | **Epic subtotal** | | **9–15** |

**Epic acceptance criteria**

- A new request notifies staff once
- Exports respect roles

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-24-1 | Templates fill variables and open pre-filled chat | INT-001 |
| TC-24-2 | One email per new request without sensitive payload | INT-003 |
| TC-24-3 | Badge counts equal list totals | PLAT-007 |
| TC-24-4 | Verification queue posts and notifies | INT-007 |
| TC-24-5 | Exports respect role and are audited | PLAT-008 |
| TC-24-6 | Outbox emits each event exactly once; consumers idempotent | PLAT-006 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-23 | Integrated dashboard and metrics dictionary | 8–11 |
| EP-24 | Notifications, WhatsApp and payment workflow | 9–15 |
| | **Phase total** | **17–26** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
