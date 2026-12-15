# Phase 4 — Finance Operating System

Milestone **M4**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** A separate, immutable double-entry ledger with traceable postings, deposits as liabilities, expenses, cash and bank, and core financial reports.

**Deliverable.** Functioning rental Finance OS.

**Depends on.** Phase 3 (bookings, returns); D-18 revenue recognition and accounting basis; D-06 and D-07 policy.

**Owner decisions required.** D-18 accounting basis and tax, D-06 deposit and refund policy, D-07 payment methods, D-09 partner vehicles (affects capital accounts).

**External dependencies.** Accountant review of chart of accounts and report formats (recommended).

**Technical uncertainties.** Accounting treatment of driver fee and deposits needs accountant confirmation. Backfill of payments recorded before the ledger exists.

## Phase exit criteria

- Trial balance is balanced; P&L, cash flow and vehicle profitability reconcile to ledger totals on a seeded dataset.
- Deposits never appear in revenue; every ledger line links to a source.
- An automated check proves no connection to the Perkasa Motors data.

## EP-15 — Ledger and chart of accounts

**Features:** Immutable ledger; Chart of accounts; Posting engine; Isolation guard.

**User stories**

- As the finance admin, I want every transaction to be a balanced, immutable entry so that reports are trustworthy.
- As the owner, I want proof that rental and trading finances are separate so that I can trust each.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-15.1 | Ledger schema, balance constraint, immutability triggers | FIN-002 | 3–4 |
| T-15.2 | Chart of accounts seed and management UI | FIN-001, FIN-005 | 2–3 |
| T-15.3 | Posting engine: rule tables, post_event, idempotency, tests | FIN-003 | 5–7 |
| T-15.4 | Isolation guard check in CI | FIN-026 | 0.5–1 |
| | **Epic subtotal** | | **10.5–15** |

**Epic acceptance criteria**

- Unbalanced entries rejected
- Posted entries cannot be changed or deleted
- Re-posting an event creates no duplicate

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-15-1 | Unbalanced entry rejected; update and delete denied | FIN-002 |
| TC-15-2 | Each event type posts expected lines; re-post is idempotent | FIN-003 |
| TC-15-3 | CoA seed complete; system accounts protected | FIN-001, FIN-005 |
| TC-15-4 | CI fails on any reference to the Perkasa Motors project | FIN-026 |

## EP-16 — Revenue, deposits and payments

**Features:** Payment recording and proofs; Verification; Deposit lifecycle; Revenue recognition; Settlement and cancellation refund.

**User stories**

- As staff, I want to record a bank transfer with proof and have finance verify it so that cash is accurate.
- As the owner, I want deposits kept out of revenue so that profit is not overstated.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-16.1 | Payments table, recording UI, proof upload | FIN-012, FIN-025 | 3–4 |
| T-16.2 | Verification flow and cash posting | FIN-012 | 2–3 |
| T-16.3 | Deposit lifecycle: receive, hold, refund, deduct, forfeit | FIN-006 | 3–4 |
| T-16.4 | Revenue recognition on return and line separation | FIN-004 | 3–4 |
| T-16.5 | Deposit settlement UI tied to return; cancellation refund policy | FIN-007, RENT-017 | 3–4 |
| | **Epic subtotal** | | **14–19** |

**Epic acceptance criteria**

- Deposits never in revenue
- Unverified payments do not post to cash
- Settlement postings match entered amounts

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-16-1 | Unverified payment does not post cash; verification does | FIN-012, FIN-025 |
| TC-16-2 | Deposit receipt changes liability only; trial balance proves it | FIN-006 |
| TC-16-3 | Revenue posted at return by line type; deposits absent | FIN-004 |
| TC-16-4 | Settlement and cancellation postings match entered amounts | FIN-007, RENT-017 |

## EP-17 — Expenses, payables and capex

**Features:** Expense management; Accounts payable; Capex and vehicle acquisition; Maintenance link.

**User stories**

- As the finance admin, I want expenses tied to a car so that I know each car's operating cost.
- As the owner, I want vehicle purchases recorded as capital so that operating profit is not distorted.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-17.1 | Expense CRUD, categories, attachments, links | FIN-008, FIN-009 | 4–5 |
| T-17.2 | Accounts payable: bills, partial payments, aging | FIN-013 | 3–4 |
| T-17.3 | Capex and vehicle acquisition records | FIN-010 | 2–3 |
| T-17.4 | Maintenance and expense link | RENT-026 | 1–2 |
| | **Epic subtotal** | | **10–14** |

**Epic acceptance criteria**

- Capex excluded from operating profit
- Receipts private
- Expense and maintenance link both ways

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-17-1 | Expense postings balanced; links resolve; receipts private | FIN-008, FIN-009 |
| TC-17-2 | Payables aging matches open bills | FIN-013 |
| TC-17-3 | Capex excluded from operating profit | FIN-010 |
| TC-17-4 | Maintenance and expense navigable both ways | RENT-026 |

## EP-18 — Cash and bank

**Features:** Accounts and balances; Transfers; Reconciliation.

**User stories**

- As the finance admin, I want each bank and cash account balance derived from the ledger so that it can be reconciled.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-18.1 | Cash and bank accounts, opening balances, transfers | FIN-011 | 2–3 |
| T-18.2 | Bank reconciliation by manual matching | FIN-023 | 3–4 |
| | **Epic subtotal** | | **5–7** |

**Epic acceptance criteria**

- Balances equal ledger sums
- Reconciled balance equals statement

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-18-1 | Account balance equals ledger sum; transfers net zero | FIN-011 |
| TC-18-2 | Reconciled balance equals statement | FIN-023 |

## EP-19 — Financial reporting

**Features:** P&L; Cash flow; Finance dashboard; Vehicle profitability and cost; Utilization; Audit and period lock; Exports.

**User stories**

- As the owner, I want a P&L, cash flow and per-car profitability so that I can decide which cars to keep.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-19.1 | Trial balance and P&L with drill-down and transaction history | FIN-015, FIN-020 | 3–4 |
| T-19.2 | Cash flow report | FIN-016 | 2–3 |
| T-19.3 | Finance dashboard | FIN-014 | 2–3 |
| T-19.4 | Vehicle profitability, operating cost and ROI | FIN-017, FIN-018, FIN-029 | 4–5 |
| T-19.5 | Utilization per dictionary | FIN-019 | 1–2 |
| T-19.6 | Finance audit trail view and period lock | FIN-021, FIN-024 | 2–3 |
| T-19.7 | Export to CSV and PDF | FIN-022 | 2–3 |
| | **Epic subtotal** | | **16–23** |

**Epic acceptance criteria**

- Reports reconcile to the trial balance
- Utilization equals dictionary definition
- Locked periods reject postings

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-19-1 | P&L equals trial balance; drill-down lists sources | FIN-015, FIN-020 |
| TC-19-2 | Opening plus movement equals closing cash | FIN-016 |
| TC-19-3 | Finance dashboard tiles equal ledger queries | FIN-014 |
| TC-19-4 | Per-vehicle totals sum to company totals; ROI and cost per day on seeded data | FIN-017, FIN-018, FIN-029 |
| TC-19-5 | Utilization equals dictionary definition on seeded data | FIN-019 |
| TC-19-6 | Locked period rejects posting; audit view limited to owner and finance | FIN-021, FIN-024 |
| TC-19-7 | Exported totals equal on-screen totals | FIN-022 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-15 | Ledger and chart of accounts | 10.5–15 |
| EP-16 | Revenue, deposits and payments | 14–19 |
| EP-17 | Expenses, payables and capex | 10–14 |
| EP-18 | Cash and bank | 5–7 |
| EP-19 | Financial reporting | 16–23 |
| | **Phase total** | **55.5–78** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
