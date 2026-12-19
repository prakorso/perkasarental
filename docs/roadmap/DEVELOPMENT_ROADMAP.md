# Development Roadmap

Part of the [PRD](../product/PRD.md) (sections 27 and 28). Each phase has its own file with epics, user stories, engineering tasks, test cases and acceptance criteria. Requirements are defined only in the [register](../product/SCOPE_AND_REQUIREMENTS.md). **No delivery dates are given**; effort is a range, and calendar time depends on owner decisions and external approvals.

## Phase overview

```mermaid
flowchart LR
  P0["P0 Discovery<br/>PRD approval"] --> P1["P1 Foundation<br/>auth, shell, CI, RLS suite, spike S-1"]
  P1 --> P2["P2 Website CMS<br/>sections, publish, SEO, tracking foundation"]
  P2 --> P3["P3 Rental Operations<br/>fleet, pricing, holds, bookings,<br/>catalog and booking form live"]
  P3 --> P4["P4 Finance OS<br/>ledger, deposits, expenses, reports"]
  P3 --> P5["P5 Marketing Analytics<br/>first-party data, attribution, dashboard"]
  P4 --> P6["P6 Integration & automation<br/>integrated dashboard, notifications"]
  P5 --> P6
  P6 --> P7["P7 QA, UAT, launch"]
  P7 --> P8["P8 Post-launch"]
```

| Phase | Name | Milestone | Epics | Dev effort (days) | Plan |
|---|---|---|---|---|---|
| 0 | Product Discovery & Architecture Foundation | M0 | 1 | 5.5–9 | [PHASE_0](PHASE_0_DISCOVERY.md) |
| 1 | Core Platform Foundation | M1 | 3 | 29–45 | [PHASE_1](PHASE_1_FOUNDATION.md) |
| 2 | Website Management & CMS | M2 | 5 | 42–64 | [PHASE_2](PHASE_2_WEBSITE_CMS.md) |
| 3 | Rental Operations | M3 | 6 | 73–104 | [PHASE_3](PHASE_3_RENTAL_OPERATIONS.md) |
| 4 | Finance Operating System | M4 | 5 | 55.5–78 | [PHASE_4](PHASE_4_FINANCE_OS.md) |
| 5 | Marketing Analytics & Tracking | M5 | 3 | 24–36 | [PHASE_5](PHASE_5_MARKETING_ANALYTICS.md) |
| 6 | Integration & Operational Automation | M6 | 2 | 17–26 | [PHASE_6](PHASE_6_INTEGRATION.md) |
| 7 | QA, UAT & Production Launch | M7 | 2 | 23–34 | [PHASE_7](PHASE_7_LAUNCH.md) |
| 8 | Post-Launch Optimization | M8 | 1 | 35–54 (backlog) | [PHASE_8](PHASE_8_POST_LAUNCH.md) |
| | **Phases 1–7 (to launch)** | | | **263.5–387** | |

## Roadmap adjustments to the suggested structure

The owner's phase list is kept. These changes are recommended because of dependencies found during discovery (all **proposed**, DL-24):

| ID | Adjustment | Reason |
|---|---|---|
| RA-1 | Vehicle catalog section and vehicle detail modal (WEB-007, WEB-008) are delivered in **Phase 3**, not Phase 2. Phase 2 publishes the site with all non-vehicle sections. | They read fleet, price and availability data that exist only after Phase 3 begins. A Phase 2 version would use throwaway mock data. |
| RA-2 | Tracking **foundation** (consent, GTM, GA4, Meta Pixel, UTM capture, event taxonomy) moves from Phase 5 into **Phase 2**. Collector, attribution, server-side conversions and dashboards stay in Phase 5. | Once the site is public, un-instrumented traffic is lost data that cannot be recovered. |
| RA-3 | A technical **spike S-1** (edge snapshot, performance baseline) runs in **Phase 1** before the CMS is built. | The whole publish model depends on it; failure changes the stack (ADR-001). |
| RA-4 | Finance **posting-key design** (booking and vehicle references on payments, deposits and quotes) is part of Phase 3 data modelling even though the ledger is built in Phase 4. | Avoids a destructive migration. Until Phase 4 ships, payments outside the system need a backfill (R-12, D-23). |
| RA-5 | **Testing is continuous.** Tests are written inside each epic; Phase 7 verifies, hardens and adds end-to-end and performance suites rather than starting testing. | Late testing hides defects, especially in concurrency and finance. |

## Critical path and parallelism

Critical path: D-01/D-02/D-03/D-19 decisions → Phase 1 (S-1) → Phase 2 → Phase 3 (pricing, availability, booking) → Phase 4 (finance) → Phase 6 → Phase 7. Phases 4 and 5 are independent after Phase 3 and can run in parallel with a second developer, saving roughly the shorter of the two (about 24–36 days) minus coordination.

## Launch options (D-23)

| Option | Scope at launch | Benefit | Risk |
|---|---|---|---|
| **Staged (recommended default)** | After Phase 3 plus a targeted subset of Phase 7 (security review, RLS and concurrency suites, UAT of J1–J5): public site, booking requests, holds, confirmations, handover and return, customers, calendar, tracking foundation. Payments are handled outside the system. Finance, marketing dashboards and integrations follow. | Earlier operational value and real data to test with | Payment backfill and double handling until Phase 4 (R-12); two cut-overs |
| Single launch | After Phase 7 | One clean cut-over; finance live from day one | Longest time to first value; larger untested scope at launch |

## Estimation basis

- **Unit:** focused development days for **one full-stack developer working with an AI coding agent**, including self-review, writing and running the tests listed in the phase file, and fixing issues. Without AI assistance, expect roughly 1.5 to 2 times these values (Low confidence).
- **Included:** design implementation from supplied references, migrations, functions, UI, tests, documentation updates, preview deploys.
- **Excluded:** owner decision time, content creation, account provisioning, third-party approvals and review times (ad platforms, WhatsApp provider), legal and accountant review, owner UAT time, hosting costs, and rework from late changes to decisions D-01 to D-23.
- **Confidence:** phase ranges are Low to Medium until the Perkasa OS references (D-19) and decisions D-04, D-06, D-18 are known. Phase 3 and 4 carry the widest uncertainty.
- **Ranges are not commitments** and no calendar date follows from them. Re-estimate at the end of each phase using actuals.

## What each estimate does and does not cover

| Category | Items |
|---|---|
| Estimated development effort | The task tables in each phase file (sum shown above) |
| External integration dependencies | GTM/GA4/Meta accounts and Pixel and CAPI tokens; Cloudflare Turnstile; email provider; WhatsApp provider approval (P2); ad-platform API approvals (P2); domain DNS |
| Owner decisions required | [OPEN_QUESTIONS](../tracking/OPEN_QUESTIONS.md): D-01, D-02, D-03, D-19 (before Phase 1); D-04 to D-08, D-21 (before Phase 3); D-18 (before Phase 4); D-13, D-14 (before Phase 5) |
| Technical uncertainties | Spike S-1 outcome; consent and tracking-prevention data loss; scheduled-job and MFA availability by plan; accounting treatment of deposits, driver fees and tax; day-rule choice |

## Governance

- Each phase starts only after the previous phase's exit criteria pass and the owner approves the next phase in writing.
- Scope changes go through the [DECISION_LOG](../tracking/DECISION_LOG.md); new or changed requirements update the register and the traceability matrix in the same pull request.
- Implementation uses short-lived feature branches and pull requests into a protected `main`; no direct commits to `main`; no production deployment without owner approval.
- A requirement is done only when its acceptance criteria pass and its mapped tests exist and pass ([ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md)).
