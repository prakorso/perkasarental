# Data Architecture

Part of the [PRD](../product/PRD.md) (section 17). Status: **proposed**. This is a design specification, not a migration. Column lists show key fields only; exact types and names are finalized in migrations. Metric definitions live in the [PRD metrics dictionary](../product/PRD.md#111-integrated-dashboard-and-metrics-dictionary) and are not repeated here.

## 1. Principles

- Own Supabase project; **no foreign keys, views or functions that cross to Perkasa Motors**. Cross-business data, when needed, leaves through a read-only aggregate API (INT-005).
- UUID primary keys; `created_at`, `updated_at`; soft delete only where stated; money as `bigint` IDR (no decimals, no floats); timestamps `timestamptz`, shown in WIB.
- State and policy are enforced by constraints and functions (exclusion constraint, balance check, transition function), not by application code alone.
- Schemas: `public` (exposed through PostgREST: public views, selected RPC), `app` (internal tables and functions, not exposed), `ledger` (finance tables, not exposed directly), `analytics` (events), `audit`. Exposure is by explicit grants to views and functions; base tables are not granted to `anon`.
- Every table has RLS enabled; no policy means no access.

## 2. Domain map

```mermaid
erDiagram
  staff_members ||--o{ audit_log : acts
  pages ||--o{ page_sections : contains
  pages ||--o{ publications : "versions"
  media_assets ||--o{ page_sections : "referenced by"
  vehicles ||--o{ vehicle_images : has
  vehicles ||--o{ vehicle_services : offers
  service_types ||--o{ vehicle_services : "type of"
  vehicle_services ||--o{ vehicle_prices : prices
  vehicle_prices ||--o{ price_tiers : tiers
  vehicles ||--o{ vehicle_blocks : "occupied by"
  customers ||--o{ bookings : places
  vehicles ||--o{ bookings : "requested for"
  bookings ||--o{ booking_events : trail
  bookings ||--o| vehicle_blocks : "holds/confirms"
  bookings ||--o{ handover_records : "handover and return"
  leads ||--o| bookings : "converts to"
  sessions ||--o{ web_events : emits
  sessions ||--o{ leads : attributed
  bookings ||--o{ payments : paid_by
  bookings ||--o{ journal_entries : "sources"
  vehicles ||--o{ journal_lines : "tags"
  journal_entries ||--|{ journal_lines : "balanced lines"
  ledger_accounts ||--o{ journal_lines : "posted to"
  vehicles ||--o{ expenses : incurs
  expenses ||--o{ bills : "on credit"
  cash_accounts ||--o{ payments : receives
```

## 3. Tables by domain

### 3.1 Platform
| Table | Key columns and rules |
|---|---|
| `staff_members` | `user_id` (auth.users), `role` (owner, manager, operations, finance, marketing), `display_name`, `active`. At least one active owner (trigger). |
| `role_permissions` | `role`, `permission` (e.g. `bookings.write`), seeded; read by `has_permission()` |
| `business_settings` | single row: business name, timezone, WhatsApp number, hold defaults, rental rules (day rule, min/max days, advance window, buffer, grace), consent text, GTM/GA4/Pixel IDs |
| `audit_log` (schema `audit`) | `id`, `at`, `actor_id`, `action`, `table_name`, `record_id`, `before`, `after` (PII-minimised); INSERT by trigger only; UPDATE and DELETE revoked from all roles and blocked by trigger |
| `domain_events` (P2) | `id`, `type`, `payload`, `occurred_at`, `delivered_at` outbox |

### 3.2 Website / CMS
| Table | Key columns and rules |
|---|---|
| `pages` | `slug`, `title`, `status` (draft, live, archived), `live_publication_id` |
| `page_sections` | `page_id`, `section_type`, `position`, `is_visible`, `content jsonb`, `schema_version`, `deleted_at` (soft delete 30 days). Content validated against the registry schema before save and before publish. |
| `publications` | `page_id`, `version`, `snapshot jsonb` (compiled sections, SEO, settings subset), `published_by`, `published_at`; immutable |
| `media_assets` | `path_full`, `path_thumb`, `alt`, `width`, `height`, `bytes`, `source` (upload or imported URL), `in_use_count` derived |
| `promotions` | `title`, `description`, `image_id`, `starts_at`, `ends_at`, `vehicle_ids[]`, `cta` |
| `seo_settings` | per page: title, description, canonical, OG fields, robots flag |

### 3.3 Rental
| Table | Key columns and rules |
|---|---|
| `vehicles` | one row per physical car: `slug`, `display_name`, `brand`, `model`, `year`, `color`, `category`, `seats`, `transmission`, `fuel`, `features[]`, `description`, `ownership_type` (owned, partner, financed), `plate_number` unique, `vin`, `odometer`, `status` (draft, active, maintenance, retired), `is_published`, `model_group` (optional) |
| `vehicle_images` | `vehicle_id`, `path_full`, `path_thumb`, `alt`, `position`, `is_cover` (one cover per vehicle) |
| `service_types` | `code` (self_drive, with_driver, extensible), `name`, `description`, `active` |
| `vehicle_services` | `vehicle_id`, `service_type_id`, `enabled`; unique pair; a published vehicle needs at least one enabled |
| `vehicle_prices` | `vehicle_service_id`, `base_per_day`, `deposit`, `effective_from`, `effective_to` (history preserved; no overlapping effective ranges) |
| `price_tiers` | `vehicle_price_id`, `min_days`, `max_days`, `per_day` (or `flat`); no overlap or gap within a price |
| `vehicle_blocks` | `vehicle_id`, `period tstzrange`, `kind` (hold, confirmed, maintenance, owner_use), `booking_id` null, `expires_at` (hold only), `released_at`, `created_by`. **`EXCLUDE USING gist (vehicle_id WITH =, period WITH &&) WHERE (released_at IS NULL)`** requires `btree_gist`. Check: hold needs `expires_at`. |
| `customers` | `name`, `phone_e164` unique, `email`, `notes`, `consent_at` |
| `leads` | `lead_code` unique, `source` (form, whatsapp_click, manual), `session_id`, `attribution jsonb` (first/last touch, UTM, click IDs, landing path), `vehicle_id`, `created_at`, `booking_id` null |
| `bookings` | `reference` unique, `vehicle_id`, `customer_id`, `service_type_id`, `start_at`, `end_at`, `with_driver_notes`, `pickup_location`, `return_location`, `status` (requested, on_hold, confirmed, active, returned, closed, cancelled, rejected), `quote jsonb` (lines, rule versions), `quoted_total`, `final_total`, `deposit_amount`, `hold_expires_at`, `assigned_to`, `lead_id`, `attribution jsonb` (copied), `idempotency_key` unique, `notes` |
| `booking_events` | `booking_id`, `from_status`, `to_status`, `actor_id` (null = system or customer), `note`, `at` (append-only) |
| `handover_records` | `booking_id`, `type` (handover, return), `at`, `odometer`, `fuel_level`, `checklist jsonb`, `damage_notes`, `extra_charges jsonb`, `photos[]` (private paths), `staff_id` |
| `maintenance_records` | `vehicle_id`, `block_id`, `description`, `scheduled period`, `status`, `expense_id` null |
| `drivers` (P2) | `name`, `phone`, `active`; assignment to bookings |

### 3.4 Finance (schema `ledger`; **no table shared with Perkasa Motors**)
| Table | Key columns and rules |
|---|---|
| `ledger_accounts` | `code`, `name`, `type` (asset, liability, equity, revenue, expense), `is_system`, `active` |
| `journal_entries` | `id`, `posted_at`, `description`, `source_type`, `source_id`, `booking_id`, `vehicle_id` null, `posted_by`, `reverses_entry_id` null, `period` ; unique `(source_type, source_id, rule_code)` for idempotency |
| `journal_lines` | `entry_id`, `account_id`, `debit`, `credit` (one is zero), `vehicle_id`, `booking_id`, `memo`. Deferred constraint: sum(debit) = sum(credit) per entry. UPDATE and DELETE blocked for all roles; corrections only by reversing entry. |
| `cash_accounts` | `name`, `type` (cash, bank), `ledger_account_id`, `opening_balance`, `active` |
| `payments` | `booking_id`, `kind` (deposit, prepayment, balance, refund), `amount`, `method`, `paid_at`, `cash_account_id`, `proof_path` (private), `status` (recorded, verified, rejected), `verified_by`, `verified_at`. Only `verified` creates a journal entry. |
| `expenses` | `category`, `payee`, `amount`, `incurred_at`, `paid` (bool), `cash_account_id`, `vehicle_id`, `booking_id`, `maintenance_id`, `receipt_path`, `bill_id` |
| `bills` | `payee`, `amount`, `due_on`, `status`, partial payments table |
| `vehicle_assets` | `vehicle_id`, `acquisition_cost`, `acquired_on`, `funding_source`, `in_service_on` (capex record) |
| `period_locks` | `period`, `locked_by`, `locked_at` |
| `bank_statement_lines` | statement import or manual rows for reconciliation, `matched_line_id` |

### 3.5 Marketing analytics (schema `analytics`)
| Table | Key columns and rules |
|---|---|
| `sessions` | `id`, `visitor_id`, `started_at`, `landing_path`, `referrer_host`, `utm_*`, click-ID presence and values (hashed where required), `channel`, `device_class`, `country`, `region`, `is_bot`, `is_staff`, `consent_state` |
| `web_events` | `session_id`, `event_id` unique, `name`, `props jsonb` (validated against taxonomy), `at`; **no IP, no PII**; purged after 90 days (A-09) |
| `daily_aggregates` | per day, channel, landing path: sessions, visitors, leads, bookings (kept indefinitely) |
| `ad_spend` | `date`, `channel`, `campaign`, `amount`, `currency`, `source` (manual, api) |
| `channel_rules` | ordered rules for classification (MKT-011) |

## 4. State machines and key functions

| Function | Responsibility |
|---|---|
| `has_permission(permission)` | Security-definer permission check used by policies |
| `quote_booking(vehicle, service, start, end, options)` | Itemized quote from prices, tiers and rules; stable and deterministic |
| `get_busy_ranges(vehicle, from, to)` | Ranges only (excluding expired holds) for public calendars |
| `submit_booking_request(...)` | Callable only by the service role (Edge Function): validates, upserts customer, creates lead, booking (`requested`), stores quote snapshot; **never inserts a block** |
| `place_hold(booking, hours)`, `extend_hold`, `release_hold` | Release expired holds on that vehicle first, then insert or update the block; capped by settings |
| `transition_booking(booking, to_status, note)` | Checks the transition table, manages blocks, writes `booking_events`, emits domain event |
| `confirm_booking(booking)` | Converts hold or request to a confirmed block atomically; raises a readable error on overlap |
| `post_event(rule_code, source_type, source_id, ...)` | Posting engine; idempotent; produces balanced entries |
| `reverse_entry(entry_id, reason)` | Posts mirrored lines; the original remains |
| Metric views (`m_*`) | One view per dictionary metric; dashboard reads only these |

**Transition table** (authoritative rules in [PRD 16.1](../product/PRD.md#161-booking-lifecycle-authoritative)): requested → on_hold, confirmed, rejected; on_hold → confirmed, requested, cancelled; confirmed → active, cancelled; active → returned; returned → closed. Anything else raises.

**Concurrency:** the exclusion constraint is the arbiter. Functions catch the violation and return a user-readable overlap message. A parallel-session test (20 sessions) is a release gate (TC-11-1, TC-12-3).

## 5. Pricing data rules

Price and tier history is effective-dated; `quote_booking` selects the row effective at the booking creation time. The quote JSON stored on the booking records: line items, price row IDs, rule version, day rule, and computed days. Staff override stores the original total, the override and the reason in `booking_events`.

## 6. Chart of accounts seed

System accounts (`is_system`) cannot be deleted; names are editable by finance within constraints. Codes are placeholders to be finalized with an accountant (D-18).

| Group | Accounts |
|---|---|
| Assets | Cash; Bank accounts (one per bank account); Accounts receivable (customers); Vehicles (fixed assets, at cost); Accumulated depreciation (P2); Prepaid expenses (optional) |
| Liabilities | **Customer deposits**; **Customer prepayments**; Accounts payable; Driver and staff payable (optional) |
| Equity | Owner capital; Owner drawings; Retained earnings |
| Revenue | Rental revenue (self-drive); Driver fee revenue; Overtime revenue; Delivery and pickup revenue; Damage and other recoveries; Cancellation income; Other income |
| Operating expenses | Maintenance and repair; Fuel; Insurance; Vehicle tax and registration; Cleaning; Driver cost; Marketing and advertising; Subscriptions and software; Administration; Bank fees; Other operating |
| Non-operating | Depreciation (P2); Interest (if financed) |

Capital expenditure posts to **Vehicles** (asset), never to an operating expense account.

## 7. Indexing, volume and retention

- GiST on `vehicle_blocks (vehicle_id, period)` (also created by the constraint); btree on `bookings (status, start_at)`, `bookings (vehicle_id, start_at)`, `journal_lines (account_id, entry_id)`, `journal_lines (vehicle_id)`, `leads (lead_code)`, `web_events (session_id, at)`.
- Expected volume: bookings in the thousands per year; journal lines in tens of thousands per year; web events in the low millions per year before purge. Partition `web_events` monthly only if needed.
- Retention: raw `web_events` 90 days; `daily_aggregates` indefinite; `audit_log` and ledger indefinite; customers and booking PII per policy (SEC-006, D-10); soft-deleted sections purged after 30 days; expired holds retained as released blocks for audit.

## 8. Migration and test conventions

- One migration per change set, named by sequence and purpose; applied by CLI; every migration reviewed for backward compatibility with the deployed frontend.
- Seed data (service types, role permissions, chart of accounts, channel rules) in migrations; **demo and test data in a separate seed file never run in production**.
- Database tests (SQL) live with migrations: RLS matrix, constraints, state machine, posting rules, concurrency, metric views against a deterministic seeded dataset.

## 9. Isolation proof

A CI check (FIN-026) fails if the repository references another Supabase project, imports a trading schema, or defines a foreign table or extension link to another database. The Garasi Perkasa project has no credentials of any Perkasa Motors system.
