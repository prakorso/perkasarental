# Phase 7 — QA, UAT & Production Launch

Milestone **M7**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** Verify, harden and launch.

**Deliverable.** Production-ready Garasi Perkasa OS.

**Depends on.** Phases 1 to 6 complete for P0 scope.

**Owner decisions required.** UAT sign-off; D-15 production plan; legal review of privacy text (D-10, D-14).

**External dependencies.** Production domain, production plans, legal review.

**Technical uncertainties.** UAT feedback volume; third-party platform review times.

## Phase exit criteria

- All P0 acceptance criteria pass; no open critical or high defects; owner UAT signed.
- Backup restore drill passed; launch checklist complete; owner approves production go-live.

## EP-25 — QA, security and performance

**Features:** Test suites; Security review; Performance and accessibility; Backup and observability.

**User stories**

- As the owner, I want evidence the system is safe and fast before customers use it.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-25.1 | Complete functional and integration suites; Playwright booking journey | — | 4–6 |
| T-25.2 | Security review and privacy procedures | SEC-008, SEC-006 | 3–4 |
| T-25.3 | Concurrency, pricing and finance reconciliation regression suites | — | 3–4 |
| T-25.4 | Performance, accessibility and browser matrix | NFR-001, NFR-002, NFR-003, NFR-004 | 3–4 |
| T-25.5 | Analytics event validation against the tracking plan | — | 1–2 |
| T-25.6 | Backup restore drill, runbooks, observability and alerts | PLAT-009, PLAT-010, NFR-006 | 2–3 |
| | **Epic subtotal** | | **16–23** |

**Epic acceptance criteria**

- No open critical or high defects
- Restore drill passes

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-25-1 | Penetration-style checklist; no open high findings | SEC-008, SEC-006 |
| TC-25-2 | Performance, accessibility and browser matrix | NFR-001, NFR-002, NFR-003, NFR-004 |
| TC-25-3 | Restore drill, alert on forced failure | PLAT-009, PLAT-010, NFR-006 |

## EP-26 — UAT and launch

**Features:** UAT; Production deployment; Hypercare.

**User stories**

- As the owner, I want to run real scenarios myself before go-live so that I trust the system.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-26.1 | UAT plan, seeded scenarios, fix cycle | — | 4–6 |
| T-26.2 | Production deployment, DNS, environment cutover, launch checklist | — | 1–2 |
| T-26.3 | Launch monitoring and two-week hypercare | — | 2–3 |
| | **Epic subtotal** | | **7–11** |

**Epic acceptance criteria**

- Owner signs UAT
- Launch checklist complete

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-25 | QA, security and performance | 16–23 |
| EP-26 | UAT and launch | 7–11 |
| | **Phase total** | **23–34** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
