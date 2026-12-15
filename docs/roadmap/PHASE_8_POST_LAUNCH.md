# Phase 8 — Post-Launch Optimization

Milestone **M8**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** Stabilize, learn from real use and deliver P2 and P3 items in priority order.

**Deliverable.** Post-launch improvement roadmap and delivered enhancements.

**Depends on.** Production launch.

**Owner decisions required.** Prioritization of P2 and P3 backlog; D-09, D-10, D-16, D-17 as they become relevant.

**External dependencies.** Ad platform API approvals; WhatsApp provider.

**Technical uncertainties.** Real usage will reorder the backlog.

## Phase exit criteria

- Backlog re-prioritized with owner after 30 days of production data.

## EP-27 — Post-launch backlog

**Features:** P2 and P3 items.

**User stories**

- As the owner, I want improvements prioritized from real usage so that investment follows value.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-27.1 | Weekday and weekend and special-date pricing | RENT-029, RENT-030 | 4–6 |
| T-27.2 | Promo codes | RENT-031 | 3–4 |
| T-27.3 | WhatsApp Business API automation | INT-002 | 4–6 |
| T-27.4 | Google Calendar ICS feed | INT-004 | 2–3 |
| T-27.5 | Ad platform spend imports and Search Console | MKT-019, MKT-021 | 4–6 |
| T-27.6 | Consolidated reporting API | INT-005 | 3–5 |
| T-27.7 | SSO or unified business selector | INT-006 | 3–5 |
| T-27.8 | Depreciation and tax treatment | FIN-027, FIN-028 | 3–5 |
| T-27.9 | Partner vehicles, driver management, identity documents | RENT-032, RENT-035, RENT-033 | 6–10 |
| T-27.10 | Multiple pages and campaign variants | WEB-022 | 3–4 |
| | **Epic subtotal** | | **35–54** |

**Epic acceptance criteria**

- Each item re-validated against current business need before build

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-27-1 | Re-validate each backlog item against its acceptance criteria when scheduled | RENT-029, RENT-030, RENT-031, RENT-032, RENT-033, RENT-035, INT-002, INT-004, INT-005, INT-006, MKT-019, MKT-021, FIN-027, FIN-028, WEB-022 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-27 | Post-launch backlog | 35–54 |
| | **Phase total** | **35–54** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
