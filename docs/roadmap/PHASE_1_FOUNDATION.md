# Phase 1 — Core Platform Foundation

Milestone **M1**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** A deployable, secured, empty-but-real Garasi Perkasa OS: sign-in, roles, admin shell, settings, audit log, CI and environments.

**Deliverable.** Functional Garasi Perkasa OS foundation.

**Depends on.** Phase 0 approval; D-01, D-02, D-03.

**Owner decisions required.** D-01 roles, D-02 repo/accounts, D-03 stack, D-15 plan (MFA, backups), D-19 UI references.

**External dependencies.** Supabase and Netlify accounts; Cloudflare account for Turnstile (used from Phase 2).

**Technical uncertainties.** Spike S-1 (edge snapshot, performance budget) may force the fallback stack in ADR-001. MFA availability on the chosen plan.

## Phase exit criteria

- A signed-in owner can invite staff, change roles and open an empty admin shell; unauthenticated users see nothing.
- RLS test suite runs in CI and passes; migrations rebuild an empty database from scratch.
- Spike S-1 concluded with a written result and the stack decision confirmed.

## EP-01 — Repository, environments and delivery pipeline

**Features:** Dedicated repository; Dev and prod Supabase projects; Netlify site with previews; CI pipeline; Spike S-1.

**User stories**

- As a developer, I want every change validated by CI so that regressions and secrets never reach production.
- As the owner, I want preview links per change so that I can review before release.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-01.1 | Create dedicated private repository, protect main, PR template and branch rules | PLAT-004 | 0.5–1 |
| T-01.2 | Spike S-1: edge snapshot injection, caching, Core Web Vitals baseline, write ADR-001 result | WEB-016, NFR-001 | 2–3 |
| T-01.3 | Scaffold app: React, TypeScript, router, lint, test runner, public and admin entry points | PLAT-004 | 1.5–2.5 |
| T-01.4 | Create dev and prod Supabase projects, CLI, migration pipeline, seed separation | PLAT-005 | 1.5–2.5 |
| T-01.5 | Netlify site, environment variables, deploy previews, baseline security headers and CSP | PLAT-004, SEC-005 | 1–2 |
| T-01.6 | CI: typecheck, lint, unit tests, migrations on ephemeral database, secret scan, dependency scan | SEC-002, SEC-007, PLAT-005 | 2–3 |
| | **Epic subtotal** | | **8.5–14** |

**Epic acceptance criteria**

- A pull request produces a preview deployment
- Fresh database rebuilds from migrations in CI
- Planted secret fails CI
- Spike S-1 ADR written

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-01-1 | CI rebuilds the database from migrations and runs the suite | PLAT-005, PLAT-004 |
| TC-01-2 | A planted fake secret and a vulnerable dependency fail CI | SEC-002, SEC-007 |
| TC-01-3 | Security header scan of the preview deployment | SEC-005 |
| TC-01-4 | Spike S-1: HTML contains hero and meta; budgets measured | WEB-016, NFR-001 |

## EP-02 — Authentication, roles and permissions

**Features:** Supabase Auth sign-in; Roles and permission matrix; Staff management; MFA; RLS test harness.

**User stories**

- As the owner, I want to invite staff with specific roles so that each person sees only what they need.
- As a staff member, I want a safe sign-in and password reset so that I can work independently.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-02.1 | staff_members, roles, role_permissions and has_permission() | AUTH-002, AUTH-003 | 2–3 |
| T-02.2 | Sign-in, sign-out, reset, route guards, session handling, sign-up disabled | AUTH-001, AUTH-004 | 2–3 |
| T-02.3 | Staff management UI with invite, role change, deactivate and last-owner guard | AUTH-006, AUTH-007 | 2–3 |
| T-02.4 | MFA enrolment and enforcement for owner and finance | AUTH-005 | 1–2 |
| T-02.5 | RLS and privilege test harness with baseline role matrix | SEC-001, AUTH-003 | 3–4 |
| | **Epic subtotal** | | **10–15** |

**Epic acceptance criteria**

- Anon reads and writes nothing private
- Role matrix enforced in the database
- Last owner cannot be removed

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-02-1 | Sign-up endpoint rejected; invited user can sign in; reset flow works | AUTH-001, AUTH-004 |
| TC-02-2 | Role x table x operation matrix as anon, each role and a non-staff user | AUTH-002, AUTH-003, SEC-001 |
| TC-02-3 | Deactivated user loses access; last owner cannot be removed | AUTH-006, AUTH-007 |
| TC-02-4 | Owner without MFA cannot reach admin data when enforced | AUTH-005 |

## EP-03 — Admin shell, settings and audit

**Features:** Design tokens and UI kit; Sidebar navigation and business selector; Settings module; Audit log and viewer.

**User stories**

- As a staff member, I want a consistent navigable admin so that I find tasks quickly.
- As the owner, I want a tamper-resistant audit log so that I can see who changed what.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-03.1 | Design tokens and shared UI kit | PLAT-002 | 2–3 |
| T-03.2 | Admin layout, sidebar, role-aware navigation, responsive behaviour | PLAT-002 | 2–3 |
| T-03.3 | Business selector component driven by static config | PLAT-002 | 0.5–1 |
| T-03.4 | business_settings table and settings UI | PLAT-003 | 2–3 |
| T-03.5 | audit_log table, trigger framework, append-only enforcement | PLAT-001 | 3–4 |
| T-03.6 | Audit viewer for owner | PLAT-001 | 1–2 |
| | **Epic subtotal** | | **10.5–16** |

**Epic acceptance criteria**

- Navigation shows only permitted items
- Settings changes take effect without deployment
- Audit rows cannot be edited or deleted

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-03-1 | Navigation shows only permitted items per role; selector lists businesses | PLAT-002 |
| TC-03-2 | Settings change applies without deployment and is audited | PLAT-003 |
| TC-03-3 | UPDATE and DELETE on audit_log denied to every role including owner | PLAT-001 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-01 | Repository, environments and delivery pipeline | 8.5–14 |
| EP-02 | Authentication, roles and permissions | 10–15 |
| EP-03 | Admin shell, settings and audit | 10.5–16 |
| | **Phase total** | **29–45** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
