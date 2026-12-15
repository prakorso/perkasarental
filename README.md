# Garasi Perkasa OS

Garasi Perkasa is the car rental business of the Perkasa ecosystem. **Garasi Perkasa OS** is its operating system: website management (CMS), rental operations, a dedicated Finance OS, and marketing analytics, in one admin dashboard. It is a separate application with separate data from Perkasa Motors (vehicle trading).

## Status

**Documentation and planning only. No application code exists yet.** The product requirements and roadmap are a draft awaiting owner approval.

## Rule for all development

> **Development must follow the approved [PRD](docs/product/PRD.md) and the [roadmap](docs/roadmap/DEVELOPMENT_ROADMAP.md).**
> Do not start Phase 1, change requirements, or add features outside the requirements register without an approved entry in the [decision log](docs/tracking/DECISION_LOG.md). If the PRD and any other document disagree, the PRD wins.

Before writing code, a developer or AI coding agent should read, in this order:

1. [docs/product/PRD.md](docs/product/PRD.md), the single source of truth
2. [docs/product/SCOPE_AND_REQUIREMENTS.md](docs/product/SCOPE_AND_REQUIREMENTS.md), the requirement register (IDs, priorities, acceptance criteria)
3. The architecture documents in [docs/architecture/](docs/architecture/)
4. The plan for the current phase in [docs/roadmap/](docs/roadmap/)
5. [docs/tracking/OPEN_QUESTIONS.md](docs/tracking/OPEN_QUESTIONS.md), to see which decisions are still open

Full index: [docs/README.md](docs/README.md).

## Non-negotiable constraints

- Separate repository, Netlify site and Supabase project; no shared tables, keys or finance with Perkasa Motors.
- Booking requests never block availability; holds and confirmed bookings do.
- Deposits are liabilities, not revenue. The ledger is immutable.
- Authorization lives in the database (RLS), and the tests are a release gate.
- No secrets in the repository.
- No merge to `main` and no production deployment without explicit owner approval.
