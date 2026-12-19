# Phase 0 — Product Discovery & Architecture Foundation

Milestone **M0**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** Validate scope, audit what exists, define the architecture and obtain owner approval of the PRD and roadmap.

**Deliverable.** Approved PRD, architecture documentation, decision log and prioritized backlog.

**Depends on.** None.

**Owner decisions required.** All open decisions are reviewed. Blocking for Phase 1: D-01, D-02, D-03, D-19.

**External dependencies.** Owner time for review; Perkasa OS admin screenshots; account creation (GitHub, Netlify, Supabase).

**Technical uncertainties.** Perkasa OS admin source and design system unseen (D-19). Edge snapshot approach unproven until spike S-1.

## Phase exit criteria

- PRD, architecture, roadmap and tracking documents reviewed and approved by the owner in the pull request.
- Decisions D-01, D-02, D-03 and D-19 resolved or an explicit default accepted.
- Dedicated repository, Netlify site and Supabase projects exist (owner or delegated).

## EP-00 — Discovery, PRD and decisions

**Features:** Repository and system audit; PRD and architecture documentation; Decision register and risk register; Backlog.

**User stories**

- As the owner, I want a single approved PRD so that all development follows one definition of the product.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-00.1 | Audit perkasarental, financeperkasamotors, perkasamotors.id and the Rumah123 reference (done; see PRD section 2) | — | 1–1 |
| T-00.2 | Write PRD and supporting documents (this pull request) | — | 2–3 |
| T-00.3 | Owner review workshop: resolve blocking decisions D-01, D-02, D-03, D-19 | — | 1–2 |
| T-00.4 | Collect Perkasa OS admin screenshots and design references | — | 0.5–1 |
| T-00.5 | Provision accounts (repo, Netlify, Supabase, Cloudflare, GTM, GA4, Meta access) | — | 1–2 |
| | **Epic subtotal** | | **5.5–9** |

**Epic acceptance criteria**

- PRD and supporting documents merged after owner approval
- Open decisions have owners and recommended defaults

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-00 | Discovery, PRD and decisions | 5.5–9 |
| | **Phase total** | **5.5–9** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
