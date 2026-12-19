# Documentation Index

Status: **draft for owner review; not approved.** The PRD is the single source of truth. Each fact or rule is defined in one place and linked from the others.

## Product
| Document | Purpose |
|---|---|
| [PRD.md](product/PRD.md) | Authoritative product requirements document (33 sections plus discovery appendix) |
| [PRODUCT_VISION.md](product/PRODUCT_VISION.md) | Vision, positioning and tenets |
| [SCOPE_AND_REQUIREMENTS.md](product/SCOPE_AND_REQUIREMENTS.md) | Requirement register: IDs, rationale, priority, dependencies, acceptance criteria, phase (generated) |
| [USER_JOURNEYS.md](product/USER_JOURNEYS.md) | Journeys J1 to J8, also the UAT scenarios |
| [ACCEPTANCE_CRITERIA.md](product/ACCEPTANCE_CRITERIA.md) | Definition of Done, cross-cutting acceptance, test strategy |

## Architecture
| Document | Purpose |
|---|---|
| [SYSTEM_ARCHITECTURE.md](architecture/SYSTEM_ARCHITECTURE.md) | Components, stack decision (ADR-001), environments, flows, scale, cost |
| [DATA_ARCHITECTURE.md](architecture/DATA_ARCHITECTURE.md) | Schema design, constraints, functions, chart of accounts |
| [SECURITY_ARCHITECTURE.md](architecture/SECURITY_ARCHITECTURE.md) | Threat model, RLS plan, data classification, hardening |
| [INTEGRATION_ARCHITECTURE.md](architecture/INTEGRATION_ARCHITECTURE.md) | GA4, GTM, Meta, WhatsApp, calendar, reporting |

## Roadmap
[DEVELOPMENT_ROADMAP.md](roadmap/DEVELOPMENT_ROADMAP.md) with adjustments and estimation basis, then one file per phase (generated from the same data as the register): [0](roadmap/PHASE_0_DISCOVERY.md) · [1](roadmap/PHASE_1_FOUNDATION.md) · [2](roadmap/PHASE_2_WEBSITE_CMS.md) · [3](roadmap/PHASE_3_RENTAL_OPERATIONS.md) · [4](roadmap/PHASE_4_FINANCE_OS.md) · [5](roadmap/PHASE_5_MARKETING_ANALYTICS.md) · [6](roadmap/PHASE_6_INTEGRATION.md) · [7](roadmap/PHASE_7_LAUNCH.md) · [8](roadmap/PHASE_8_POST_LAUNCH.md)

## Tracking
| Document | Purpose |
|---|---|
| [REQUIREMENT_TRACEABILITY.md](tracking/REQUIREMENT_TRACEABILITY.md) | Requirement to epic to task to test to milestone (generated) |
| [DECISION_LOG.md](tracking/DECISION_LOG.md) | Decisions made, proposals, corrections |
| [OPEN_QUESTIONS.md](tracking/OPEN_QUESTIONS.md) | Open decision register D-01 to D-23 |
| [RISKS.md](tracking/RISKS.md) | Risk register |

## Earlier discovery documents (history, left unmodified)
- [garasi-perkasa-architecture-audit.md](garasi-perkasa-architecture-audit.md): first technical audit of the Rumah123 reference.
- [garasi-perkasa-architecture-alignment.md](garasi-perkasa-architecture-alignment.md): earlier rental-website-only alignment plan. **Superseded by the PRD where they differ** (see [DL-31](tracking/DECISION_LOG.md#corrections-and-supersessions)).

## Maintenance rule
The requirement register, traceability matrix and phase plans are **generated** from `docs/tools/requirements.txt` and `docs/tools/plan.py` by `python3 -I docs/tools/gen.py`, which also fails if a requirement has no task or test or if an identifier is unknown. Edit those two data files, regenerate, and record the reason in the decision log. Do not hand-edit the generated files. The generator is documentation tooling, not application code.
