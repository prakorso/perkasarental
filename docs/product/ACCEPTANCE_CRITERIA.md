# Acceptance Criteria

Part of the [PRD](PRD.md) (sections 29 and 30). **Per-requirement** criteria are in the [register](SCOPE_AND_REQUIREMENTS.md); **per-epic** criteria and test cases are in the phase files; **per-phase exit criteria** are in each phase file. This document holds only what applies across them.

## Definition of Done

A task, story or requirement is done only when **all** apply:

1. Its acceptance criteria in the register pass.
2. The mapped test cases exist, are automated where feasible, and pass in CI ([traceability](../tracking/REQUIREMENT_TRACEABILITY.md)).
3. Database changes are migrations, rebuild from scratch in CI, and include RLS tests for any new table, view, function or storage policy.
4. No secret, token or personal data in code, fixtures, logs or documentation (CI secret scan green).
5. Server-side validation exists; the browser is not the only check.
6. Audit-log coverage exists for any change of sensitive data.
7. Accessibility, mobile layout and Indonesian copy are checked for any UI change.
8. Documentation is updated in the same pull request: register, traceability, decision log if a rule changed.
9. Reviewed via pull request and deployed to a preview; the owner or delegate has seen it for owner-facing features.
10. No known critical or high defect remains open.

## Cross-cutting acceptance

| Area | Criterion |
|---|---|
| Isolation | No reference, key, table or function links Garasi Perkasa to Perkasa Motors (CI check, FIN-026) |
| Security | RLS matrix suite passes with zero differences from the declared matrix (SEC-001) |
| No client trust | Changing a request price, status or role from the browser cannot alter server decisions |
| Availability | No overlapping unreleased blocks exist; parallel tests pass (RENT-018, TC-11-1) |
| Pricing | Every quote shown equals the server quote (golden tests) |
| Money | Trial balance is balanced; deposits are absent from revenue; every ledger line links to a source |
| Metrics | Every dashboard number has a dictionary entry and a view; unavailable metrics show not available |
| Privacy | No analytics before consent; no PII in events, notifications or logs |
| Performance | Public page meets budgets from spike S-1 |
| Recovery | Restore drill completed and documented |

## Phase gates

Exit criteria are defined once per phase: [Phase 0](../roadmap/PHASE_0_DISCOVERY.md#phase-exit-criteria), [1](../roadmap/PHASE_1_FOUNDATION.md#phase-exit-criteria), [2](../roadmap/PHASE_2_WEBSITE_CMS.md#phase-exit-criteria), [3](../roadmap/PHASE_3_RENTAL_OPERATIONS.md#phase-exit-criteria), [4](../roadmap/PHASE_4_FINANCE_OS.md#phase-exit-criteria), [5](../roadmap/PHASE_5_MARKETING_ANALYTICS.md#phase-exit-criteria), [6](../roadmap/PHASE_6_INTEGRATION.md#phase-exit-criteria), [7](../roadmap/PHASE_7_LAUNCH.md#phase-exit-criteria), [8](../roadmap/PHASE_8_POST_LAUNCH.md#phase-exit-criteria). The owner approves moving to the next phase in writing.

## Test strategy

| Layer | Scope | Tooling (to be chosen at implementation) |
|---|---|---|
| Database tests | Constraints, state machine, quote engine, posting rules, metric views, RLS matrix, concurrency | SQL test framework run against an ephemeral database in CI |
| Unit tests | Event taxonomy, section schemas, formatting, date and day-rule helpers | TypeScript test runner |
| Integration tests | Edge Functions against a local stack (Turnstile mocked) | Same runner |
| End-to-end | Booking request, hold and confirmation, publish and rollback, handover and return | Browser automation |
| Performance and accessibility | Mobile budgets, keyboard and screen-reader checks | Lighthouse, axe |
| Analytics validation | GA4 DebugView, Meta diagnostics, first-party QA panel against the tracking plan | Manual plus automated taxonomy checks |
| Finance reconciliation | Seeded dataset reconciled to independent SQL | SQL tests |
| Resilience | Backup restore drill, forced-failure alert | Runbook |

Test data is synthetic and never copied from production.

## Defect severity

| Severity | Meaning | Launch effect |
|---|---|---|
| Critical | Data exposure, double booking, wrong money posting, outage | Blocks |
| High | Core flow broken without workaround | Blocks |
| Medium | Core flow degraded or workaround exists | Owner decides |
| Low | Cosmetic or minor | Backlog |

## UAT scenarios

The owner (or delegate) executes J1 to J8 from [USER_JOURNEYS](USER_JOURNEYS.md) on a production-like environment with seeded data, plus: a price change with an existing booking, a hold expiry, a cancellation with refund per policy, a deposit deduction, a locked-period posting attempt, a user deactivation, and a rollback of a published page. Each scenario is signed as pass, pass with notes, or fail. UAT passes when all critical scenarios pass and no critical or high defect is open.

## Launch readiness

The [PRD launch checklist](PRD.md#31-production-launch-checklist) must be fully ticked, and the owner must give written approval for production deployment.
