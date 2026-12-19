# Single source for epics, tasks, tests and phase metadata. Consumed by gen.py (docs tooling, not application code).
PHASES = {
0: dict(name="Product Discovery & Architecture Foundation", slug="PHASE_0_DISCOVERY", ms="M0",
  goal="Validate scope, audit what exists, define the architecture and obtain owner approval of the PRD and roadmap.",
  deliverable="Approved PRD, architecture documentation, decision log and prioritized backlog.",
  deps="None.",
  owner="All open decisions are reviewed. Blocking for Phase 1: D-01, D-02, D-03, D-19.",
  external="Owner time for review; Perkasa OS admin screenshots; account creation (GitHub, Netlify, Supabase).",
  unc="Perkasa OS admin source and design system unseen (D-19). Edge snapshot approach unproven until spike S-1.",
  exit=["PRD, architecture, roadmap and tracking documents reviewed and approved by the owner in the pull request.",
        "Decisions D-01, D-02, D-03 and D-19 resolved or an explicit default accepted.",
        "Dedicated repository, Netlify site and Supabase projects exist (owner or delegated)."]),
1: dict(name="Core Platform Foundation", slug="PHASE_1_FOUNDATION", ms="M1",
  goal="A deployable, secured, empty-but-real Garasi Perkasa OS: sign-in, roles, admin shell, settings, audit log, CI and environments.",
  deliverable="Functional Garasi Perkasa OS foundation.",
  deps="Phase 0 approval; D-01, D-02, D-03.",
  owner="D-01 roles, D-02 repo/accounts, D-03 stack, D-15 plan (MFA, backups), D-19 UI references.",
  external="Supabase and Netlify accounts; Cloudflare account for Turnstile (used from Phase 2).",
  unc="Spike S-1 (edge snapshot, performance budget) may force the fallback stack in ADR-001. MFA availability on the chosen plan.",
  exit=["A signed-in owner can invite staff, change roles and open an empty admin shell; unauthenticated users see nothing.",
        "RLS test suite runs in CI and passes; migrations rebuild an empty database from scratch.",
        "Spike S-1 concluded with a written result and the stack decision confirmed."]),
2: dict(name="Website Management & CMS", slug="PHASE_2_WEBSITE_CMS", ms="M2",
  goal="The owner can build, preview, publish and roll back the public landing page from the admin without a developer or redeploy.",
  deliverable="Owner-managed public rental website (vehicle sections go live in Phase 3 when fleet data exists).",
  deps="Phase 1; brand assets and copy (D-20).",
  owner="D-20 brand, domain and copy; D-14 GA4/GTM/Meta access; D-13 attribution model (for consent and parameters).",
  external="Domain DNS, GTM/GA4/Meta accounts, Cloudflare Turnstile.",
  unc="Edge injection behaviour with Netlify caching; in-app browser (Instagram/Facebook) rendering.",
  exit=["Owner publishes a page edit and sees it live within 60 seconds without a deployment; rollback works.",
        "Raw HTML of the public page contains published SEO tags and hero content.",
        "Consent banner and tracking foundation fire no events before consent."]),
3: dict(name="Rental Operations", slug="PHASE_3_RENTAL_OPERATIONS", ms="M3",
  goal="Fleet, pricing, availability, booking lifecycle with holds, customers, handover and return work end to end, and the public catalog, modal and booking form go live.",
  deliverable="Operational rental management system plus a live booking-request website.",
  deps="Phase 2; D-04, D-05, D-06 (policy parts), D-08, D-21.",
  owner="D-04 rental period, D-05 hold rules, D-06 cancellation and deposit policy, D-08 driver pricing, D-21 MVP pricing scope, D-09 ownership.",
  external="Fleet data and photos; Turnstile keys.",
  unc="Rental-day rule is undecided, so the engine is built rule-driven. Timezone and DST-free WIB handling must be proven by tests.",
  exit=["Concurrency test: parallel confirmations for overlapping dates yield exactly one confirmed booking.",
        "A prospective customer can open a vehicle modal, see a server-quoted price, submit a request, and staff can hold, confirm, hand over, and receive the car back.",
        "Changing a price or rule in admin changes new quotes with no deployment and leaves existing bookings unchanged."]),
4: dict(name="Finance Operating System", slug="PHASE_4_FINANCE_OS", ms="M4",
  goal="A separate, immutable double-entry ledger with traceable postings, deposits as liabilities, expenses, cash and bank, and core financial reports.",
  deliverable="Functioning rental Finance OS.",
  deps="Phase 3 (bookings, returns); D-18 revenue recognition and accounting basis; D-06 and D-07 policy.",
  owner="D-18 accounting basis and tax, D-06 deposit and refund policy, D-07 payment methods, D-09 partner vehicles (affects capital accounts).",
  external="Accountant review of chart of accounts and report formats (recommended).",
  unc="Accounting treatment of driver fee and deposits needs accountant confirmation. Backfill of payments recorded before the ledger exists.",
  exit=["Trial balance is balanced; P&L, cash flow and vehicle profitability reconcile to ledger totals on a seeded dataset.",
        "Deposits never appear in revenue; every ledger line links to a source.",
        "An automated check proves no connection to the Perkasa Motors data."]),
5: dict(name="Marketing Analytics & Tracking", slug="PHASE_5_MARKETING_ANALYTICS", ms="M5",
  goal="Own first-party analytics, attribution to leads and bookings, server-side conversions and a marketing dashboard with honest metric definitions.",
  deliverable="Measurable marketing performance and conversion reporting.",
  deps="Phases 2 and 3 (events, leads, bookings); D-13 and D-14.",
  owner="D-13 attribution model, D-14 account access and consent policy.",
  external="Meta pixel and CAPI access token; GA4 property; ad spend data source.",
  unc="Browser tracking prevention and consent opt-outs will undercount; attribution coverage is measured, not assumed.",
  exit=["Seeded dataset produces dashboard numbers equal to independent SQL checks.",
        "Revenue by source shows attributed coverage and lists unattributed revenue.",
        "Server-side events are deduplicated in GA4 and Meta diagnostics."]),
6: dict(name="Integration & Operational Automation", slug="PHASE_6_INTEGRATION", ms="M6",
  goal="Integrated dashboard backed by a metrics dictionary, notifications, payment verification workflow and exports.",
  deliverable="Integrated business workflow.",
  deps="Phases 3 to 5; D-11 notification provider; D-12 calendar priority.",
  owner="D-11 WhatsApp provider, D-12 calendar, D-17 consolidated reporting scope.",
  external="Email provider; WhatsApp provider (if chosen).",
  unc="WhatsApp Business API approval time and per-conversation cost (verify before committing).",
  exit=["Every dashboard tile maps to a dictionary entry and a documented view.",
        "End-to-end scenario visitor to lead to booking to payment to ledger to dashboard passes."]),
7: dict(name="QA, UAT & Production Launch", slug="PHASE_7_LAUNCH", ms="M7",
  goal="Verify, harden and launch.",
  deliverable="Production-ready Garasi Perkasa OS.",
  deps="Phases 1 to 6 complete for P0 scope.",
  owner="UAT sign-off; D-15 production plan; legal review of privacy text (D-10, D-14).",
  external="Production domain, production plans, legal review.",
  unc="UAT feedback volume; third-party platform review times.",
  exit=["All P0 acceptance criteria pass; no open critical or high defects; owner UAT signed.",
        "Backup restore drill passed; launch checklist complete; owner approves production go-live."]),
8: dict(name="Post-Launch Optimization", slug="PHASE_8_POST_LAUNCH", ms="M8",
  goal="Stabilize, learn from real use and deliver P2 and P3 items in priority order.",
  deliverable="Post-launch improvement roadmap and delivered enhancements.",
  deps="Production launch.",
  owner="Prioritization of P2 and P3 backlog; D-09, D-10, D-16, D-17 as they become relevant.",
  external="Ad platform API approvals; WhatsApp provider.",
  unc="Real usage will reorder the backlog.",
  exit=["Backlog re-prioritized with owner after 30 days of production data."]),
}

EPICS = {
"EP-00": (0, "Discovery, PRD and decisions",
  ["Repository and system audit", "PRD and architecture documentation", "Decision register and risk register", "Backlog"],
  ["As the owner, I want a single approved PRD so that all development follows one definition of the product."],
  ["PRD and supporting documents merged after owner approval", "Open decisions have owners and recommended defaults"]),
"EP-01": (1, "Repository, environments and delivery pipeline",
  ["Dedicated repository", "Dev and prod Supabase projects", "Netlify site with previews", "CI pipeline", "Spike S-1"],
  ["As a developer, I want every change validated by CI so that regressions and secrets never reach production.",
   "As the owner, I want preview links per change so that I can review before release."],
  ["A pull request produces a preview deployment", "Fresh database rebuilds from migrations in CI", "Planted secret fails CI", "Spike S-1 ADR written"]),
"EP-02": (1, "Authentication, roles and permissions",
  ["Supabase Auth sign-in", "Roles and permission matrix", "Staff management", "MFA", "RLS test harness"],
  ["As the owner, I want to invite staff with specific roles so that each person sees only what they need.",
   "As a staff member, I want a safe sign-in and password reset so that I can work independently."],
  ["Anon reads and writes nothing private", "Role matrix enforced in the database", "Last owner cannot be removed"]),
"EP-03": (1, "Admin shell, settings and audit",
  ["Design tokens and UI kit", "Sidebar navigation and business selector", "Settings module", "Audit log and viewer"],
  ["As a staff member, I want a consistent navigable admin so that I find tasks quickly.",
   "As the owner, I want a tamper-resistant audit log so that I can see who changed what."],
  ["Navigation shows only permitted items", "Settings changes take effect without deployment", "Audit rows cannot be edited or deleted"]),
"EP-04": (2, "CMS foundation and section registry",
  ["Pages, sections, versions data model", "Section registry with schemas", "MVP section types", "Promotions"],
  ["As the owner, I want ready-made section types so that I assemble a page without a developer.",
   "As a developer, I want to add a new section type by registering a component so that the system grows without redesign."],
  ["Invalid content is rejected by schema", "Promotions appear and expire by date", "No raw HTML can be injected"]),
"EP-05": (2, "Media management",
  ["Drag-and-drop upload", "Image URL import", "Media library"],
  ["As the owner, I want to drag images into the page so that I do not handle file formats.",
   "As the owner, I want to paste an image URL and see a preview so that I can reuse existing images."],
  ["Oversized or wrong-type files are rejected", "URL imports are SSRF-safe", "In-use media cannot be deleted silently"]),
"EP-06": (2, "Page editor, preview and publishing",
  ["Section list editor", "Draft preview", "Publish, unpublish and rollback"],
  ["As the owner, I want to preview changes before publishing so that mistakes never go live.",
   "As the owner, I want to roll back to a previous version so that a bad edit is a one-click fix."],
  ["Publish is visible in 60 seconds with no deployment", "Rollback restores the earlier version", "Draft is never publicly visible"]),
"EP-07": (2, "Public template, SEO and performance",
  ["Public one-page template", "Edge snapshot delivery", "SEO metadata", "Contact and WhatsApp configuration"],
  ["As a visitor on a phone, I want the page to load fast and be easy to read so that I can contact the business.",
   "As the owner, I want SEO and WhatsApp share previews controlled from admin so that my links look professional."],
  ["Raw HTML contains SEO tags and hero content", "Performance budgets from spike S-1 met", "WhatsApp CTAs update from settings"]),
"EP-08": (2, "Tracking foundation",
  ["Consent banner", "GTM, GA4, Meta Pixel", "UTM and click ID capture", "Typed event taxonomy"],
  ["As the owner, I want tracking in place from the first public day so that historical campaign data is not lost.",
   "As a visitor, I want to control tracking so that my choice is respected."],
  ["No tracking before consent", "UTMs persist across the session", "Unknown events are rejected by the taxonomy module"]),
"EP-09": (3, "Fleet and public vehicle catalog",
  ["Vehicle records and statuses", "Fleet admin", "Vehicle images", "Public catalog section", "Vehicle detail modal"],
  ["As the owner, I want each physical car recorded separately so that availability and costs are per car.",
   "As a visitor, I want to open a vehicle and see photos, specs and prices so that I can decide quickly."],
  ["Plate unique, internal fields never public", "Unpublish removes the car from the site", "Modal accessible by keyboard and deep link"]),
"EP-10": (3, "Services and pricing engine",
  ["Service types", "Per-vehicle service enablement", "Base prices and duration tiers", "Quote engine", "Price snapshot", "Delivery and overtime configuration"],
  ["As the owner, I want to set self-drive and with-driver prices per car so that I never ask a developer to change a price.",
   "As a visitor, I want the price to match my chosen service and dates so that there are no surprises."],
  ["Quote golden tests pass", "Edited prices do not alter existing bookings", "With-driver-only vehicles never show self-drive"]),
"EP-11": (3, "Availability, holds and maintenance",
  ["Blocks ledger with exclusion constraint", "Availability functions", "Hold lifecycle", "Maintenance blocks", "Admin calendar"],
  ["As staff, I want to place a temporary hold so that a promising customer's dates are protected briefly.",
   "As staff, I want to block a car for maintenance so that it cannot be booked."],
  ["Overlapping unreleased blocks are impossible", "Expired holds stop blocking immediately", "Pending requests never block"]),
"EP-12": (3, "Booking intake and lifecycle",
  ["Booking and event schema", "State machine", "Submit-booking function", "Public booking form", "Confirm, cancel, reject, reschedule", "Booking admin", "Leads and attribution"],
  ["As a visitor, I want to request a booking in under a minute so that I do not need to write a long message.",
   "As staff, I want to confirm a booking only if the dates are still free so that I never double-book."],
  ["Requests never create blocks", "Only legal transitions succeed", "Duplicate submissions create one request", "Leads carry attribution"]),
"EP-13": (3, "Customers, handover and return",
  ["Customer records", "Private storage", "Handover form", "Return form"],
  ["As staff, I want a handover checklist with photos so that vehicle condition is documented.",
   "As staff, I want overtime and damage recorded at return so that charges are consistent."],
  ["Customer deduplicated by phone", "Handover requires confirmed booking", "Photos reachable only by signed URL"]),
"EP-14": (3, "Rental rules and operations overview",
  ["Rental rules settings", "Operations overview"],
  ["As the owner, I want to change rental-day, buffer and limits in settings so that policy changes need no developer.",
   "As staff, I want a daily overview so that I know what to do today."],
  ["Both day rules behave per tests", "Overview counts equal list totals"]),
"EP-15": (4, "Ledger and chart of accounts",
  ["Immutable ledger", "Chart of accounts", "Posting engine", "Isolation guard"],
  ["As the finance admin, I want every transaction to be a balanced, immutable entry so that reports are trustworthy.",
   "As the owner, I want proof that rental and trading finances are separate so that I can trust each."],
  ["Unbalanced entries rejected", "Posted entries cannot be changed or deleted", "Re-posting an event creates no duplicate"]),
"EP-16": (4, "Revenue, deposits and payments",
  ["Payment recording and proofs", "Verification", "Deposit lifecycle", "Revenue recognition", "Settlement and cancellation refund"],
  ["As staff, I want to record a bank transfer with proof and have finance verify it so that cash is accurate.",
   "As the owner, I want deposits kept out of revenue so that profit is not overstated."],
  ["Deposits never in revenue", "Unverified payments do not post to cash", "Settlement postings match entered amounts"]),
"EP-17": (4, "Expenses, payables and capex",
  ["Expense management", "Accounts payable", "Capex and vehicle acquisition", "Maintenance link"],
  ["As the finance admin, I want expenses tied to a car so that I know each car's operating cost.",
   "As the owner, I want vehicle purchases recorded as capital so that operating profit is not distorted."],
  ["Capex excluded from operating profit", "Receipts private", "Expense and maintenance link both ways"]),
"EP-18": (4, "Cash and bank",
  ["Accounts and balances", "Transfers", "Reconciliation"],
  ["As the finance admin, I want each bank and cash account balance derived from the ledger so that it can be reconciled."],
  ["Balances equal ledger sums", "Reconciled balance equals statement"]),
"EP-19": (4, "Financial reporting",
  ["P&L", "Cash flow", "Finance dashboard", "Vehicle profitability and cost", "Utilization", "Audit and period lock", "Exports"],
  ["As the owner, I want a P&L, cash flow and per-car profitability so that I can decide which cars to keep."],
  ["Reports reconcile to the trial balance", "Utilization equals dictionary definition", "Locked periods reject postings"]),
"EP-20": (5, "First-party analytics and attribution",
  ["Sessions and events store", "Track function", "Client integration", "Channel classifier", "Retention"],
  ["As the owner, I want my own visitor and lead numbers so that I am not dependent on third-party dashboards."],
  ["Bots and staff excluded", "Channel mapping matrix passes", "Raw events purged after retention"]),
"EP-21": (5, "Server-side conversions",
  ["Meta CAPI and GA4 Measurement Protocol", "Booking and payment event emission"],
  ["As the marketer, I want confirmed bookings sent back to ad platforms so that campaigns optimize for real outcomes."],
  ["Events deduplicated", "Consent respected"]),
"EP-22": (5, "Marketing dashboard",
  ["Core dashboard", "Spend and cost metrics", "Revenue by source", "Landing page and campaign tables", "QA panel"],
  ["As the owner, I want to see which channel produces confirmed bookings so that I spend where it works."],
  ["No metric displayed without definition and source", "Unavailable metrics show not available, never zero"]),
"EP-23": (6, "Integrated dashboard and metrics dictionary",
  ["Dictionary views", "Integrated dashboard", "Funnel"],
  ["As the owner, I want one dashboard for revenue, cost, bookings, fleet and marketing so that I see the business at a glance."],
  ["Each tile has a dictionary entry", "Same period shows same totals across modules"]),
"EP-24": (6, "Notifications, WhatsApp and payment workflow",
  ["WhatsApp templates", "Email notifications", "In-app notifications", "Payment verification queue", "Exports", "Domain events"],
  ["As staff, I want to be alerted to new requests and unverified payments so that nothing waits unnoticed."],
  ["A new request notifies staff once", "Exports respect roles"]),
"EP-25": (7, "QA, security and performance",
  ["Test suites", "Security review", "Performance and accessibility", "Backup and observability"],
  ["As the owner, I want evidence the system is safe and fast before customers use it."],
  ["No open critical or high defects", "Restore drill passes"]),
"EP-26": (7, "UAT and launch",
  ["UAT", "Production deployment", "Hypercare"],
  ["As the owner, I want to run real scenarios myself before go-live so that I trust the system."],
  ["Owner signs UAT", "Launch checklist complete"]),
"EP-27": (8, "Post-launch backlog",
  ["P2 and P3 items"],
  ["As the owner, I want improvements prioritized from real usage so that investment follows value."],
  ["Each item re-validated against current business need before build"]),
}

# TID | epic | description | reqs | lo-hi
TASKS = """
T-00.1 | EP-00 | Audit perkasarental, financeperkasamotors, perkasamotors.id and the Rumah123 reference (done; see PRD section 2) | | 1-1
T-00.2 | EP-00 | Write PRD and supporting documents (this pull request) | | 2-3
T-00.3 | EP-00 | Owner review workshop: resolve blocking decisions D-01, D-02, D-03, D-19 | | 1-2
T-00.4 | EP-00 | Collect Perkasa OS admin screenshots and design references | | 0.5-1
T-00.5 | EP-00 | Provision accounts (repo, Netlify, Supabase, Cloudflare, GTM, GA4, Meta access) | | 1-2
T-01.1 | EP-01 | Create dedicated private repository, protect main, PR template and branch rules | PLAT-004 | 0.5-1
T-01.2 | EP-01 | Spike S-1: edge snapshot injection, caching, Core Web Vitals baseline, write ADR-001 result | WEB-016, NFR-001 | 2-3
T-01.3 | EP-01 | Scaffold app: React, TypeScript, router, lint, test runner, public and admin entry points | PLAT-004 | 1.5-2.5
T-01.4 | EP-01 | Create dev and prod Supabase projects, CLI, migration pipeline, seed separation | PLAT-005 | 1.5-2.5
T-01.5 | EP-01 | Netlify site, environment variables, deploy previews, baseline security headers and CSP | PLAT-004, SEC-005 | 1-2
T-01.6 | EP-01 | CI: typecheck, lint, unit tests, migrations on ephemeral database, secret scan, dependency scan | SEC-002, SEC-007, PLAT-005 | 2-3
T-02.1 | EP-02 | staff_members, roles, role_permissions and has_permission() | AUTH-002, AUTH-003 | 2-3
T-02.2 | EP-02 | Sign-in, sign-out, reset, route guards, session handling, sign-up disabled | AUTH-001, AUTH-004 | 2-3
T-02.3 | EP-02 | Staff management UI with invite, role change, deactivate and last-owner guard | AUTH-006, AUTH-007 | 2-3
T-02.4 | EP-02 | MFA enrolment and enforcement for owner and finance | AUTH-005 | 1-2
T-02.5 | EP-02 | RLS and privilege test harness with baseline role matrix | SEC-001, AUTH-003 | 3-4
T-03.1 | EP-03 | Design tokens and shared UI kit | PLAT-002 | 2-3
T-03.2 | EP-03 | Admin layout, sidebar, role-aware navigation, responsive behaviour | PLAT-002 | 2-3
T-03.3 | EP-03 | Business selector component driven by static config | PLAT-002 | 0.5-1
T-03.4 | EP-03 | business_settings table and settings UI | PLAT-003 | 2-3
T-03.5 | EP-03 | audit_log table, trigger framework, append-only enforcement | PLAT-001 | 3-4
T-03.6 | EP-03 | Audit viewer for owner | PLAT-001 | 1-2
T-04.1 | EP-04 | Schema: pages, sections, publications, promotions, with RLS | WEB-002, WEB-011 | 2-3
T-04.2 | EP-04 | Section registry framework, content schemas, renderer contract, limits | WEB-001, WEB-004 | 2-3
T-04.3 | EP-04 | MVP section types: renderers, editors, safe rich text | WEB-021, WEB-003, WEB-018 | 6-9
T-04.4 | EP-04 | Promotions CRUD and promotions section | WEB-009 | 2-3
T-05.1 | EP-05 | Storage buckets and policies; drag-and-drop upload with resize to WebP | WEB-005 | 3-4
T-05.2 | EP-05 | Image URL import Edge Function (SSRF-safe) with preview | WEB-006 | 2-3
T-05.3 | EP-05 | Media library with in-use protection | WEB-017 | 2-3
T-06.1 | EP-06 | Page editor: add, edit, soft-delete, duplicate, reorder, visibility | WEB-002 | 4-6
T-06.2 | EP-06 | Draft preview with desktop and mobile toggle | WEB-010 | 2-3
T-06.3 | EP-06 | Publish, unpublish, versions, rollback, change indicator, discard draft | WEB-011, WEB-019 | 3-4
T-07.1 | EP-07 | Public site design implementation, responsive templates | WEB-014 | 3-5
T-07.2 | EP-07 | Snapshot delivery: edge function, caching, fallback | WEB-016, WEB-012 | 2-3
T-07.3 | EP-07 | SEO metadata editor and rendering, JSON-LD, robots, sitemap, 404 | WEB-012, WEB-020 | 2-3
T-07.4 | EP-07 | Contact and WhatsApp configuration with CTA link builder | WEB-013 | 1-2
T-08.1 | EP-08 | Consent banner and consent state module | MKT-006 | 2-3
T-08.2 | EP-08 | GTM, GA4 and Meta Pixel loader with settings-driven IDs | MKT-001, MKT-002 | 1-2
T-08.3 | EP-08 | UTM and click ID capture with first and last touch persistence | MKT-003 | 1-2
T-08.4 | EP-08 | Typed event taxonomy module and dataLayer emission | MKT-005 | 2-3
T-09.1 | EP-09 | Schema: vehicles, vehicle_images, enums, RLS, public views | RENT-001, RENT-002 | 2-3
T-09.2 | EP-09 | Fleet admin: list, form, status, publish rules | RENT-001, RENT-002 | 3-4
T-09.3 | EP-09 | Vehicle images UI: reorder, cover, alt text | RENT-003 | 2-3
T-09.4 | EP-09 | Public catalog section and vehicle grid | WEB-007 | 2-3
T-09.5 | EP-09 | Vehicle detail modal with deep link and accessibility | WEB-008 | 3-4
T-10.1 | EP-10 | Schema: service_types, vehicle_services, vehicle_prices, price_tiers | RENT-004, RENT-005, RENT-006, RENT-007 | 2-3
T-10.2 | EP-10 | Pricing admin UI: services, base price, tiers, history | RENT-004, RENT-005, RENT-006, RENT-007 | 3-5
T-10.3 | EP-10 | Quote engine function with golden-file tests | RENT-008 | 4-6
T-10.4 | EP-10 | Price snapshot on booking and staff override with reason | RENT-009 | 1-2
T-10.5 | EP-10 | Delivery fee and overtime rule configuration | RENT-027 | 2-3
T-11.1 | EP-11 | vehicle_blocks schema, exclusion constraint, parallel-session tests | RENT-018 | 2-3
T-11.2 | EP-11 | Availability functions: public busy ranges and admin detail | RENT-010 | 2-3
T-11.3 | EP-11 | Maintenance and owner-use blocks UI | RENT-012 | 2-3
T-11.4 | EP-11 | Hold functions: place, extend, release, lazy expiry, scheduled sweep | RENT-015 | 3-4
T-11.5 | EP-11 | Admin availability calendar | RENT-011 | 4-6
T-12.1 | EP-12 | Schema: bookings, booking_events; transition_booking state machine | RENT-014 | 4-5
T-12.2 | EP-12 | submit-booking Edge Function: validation, Turnstile, throttle, idempotency, server quote | RENT-013, SEC-004 | 3-4
T-12.3 | EP-12 | Public booking form: date picker with busy ranges, estimate, confirmation, WhatsApp handoff | RENT-013 | 4-5
T-12.4 | EP-12 | Confirm, cancel, reject and reschedule functions | RENT-016, RENT-034 | 3-4
T-12.5 | EP-12 | Booking admin: list, filters, detail, timeline, notes | RENT-024 | 4-5
T-12.6 | EP-12 | Leads: table, WhatsApp click recording, convert to booking, manual booking | RENT-025, MKT-007 | 3-4
T-12.7 | EP-12 | Attribution snapshot copied to lead and booking | MKT-008 | 1-2
T-13.1 | EP-13 | Customers schema, dedupe by phone, UI | RENT-019 | 2-3
T-13.2 | EP-13 | Private storage bucket and signed URL helper with access logging | SEC-003 | 1-2
T-13.3 | EP-13 | Handover form, photos, state transition | RENT-020 | 3-4
T-13.4 | EP-13 | Return form, overtime calculation, damage lines | RENT-021, RENT-028 | 3-4
T-14.1 | EP-14 | Rental rules settings and engine integration (day rule, buffer, limits) | RENT-023, NFR-005 | 3-4
T-14.2 | EP-14 | Operations overview dashboard | RENT-022 | 2-3
T-15.1 | EP-15 | Ledger schema, balance constraint, immutability triggers | FIN-002 | 3-4
T-15.2 | EP-15 | Chart of accounts seed and management UI | FIN-001, FIN-005 | 2-3
T-15.3 | EP-15 | Posting engine: rule tables, post_event, idempotency, tests | FIN-003 | 5-7
T-15.4 | EP-15 | Isolation guard check in CI | FIN-026 | 0.5-1
T-16.1 | EP-16 | Payments table, recording UI, proof upload | FIN-012, FIN-025 | 3-4
T-16.2 | EP-16 | Verification flow and cash posting | FIN-012 | 2-3
T-16.3 | EP-16 | Deposit lifecycle: receive, hold, refund, deduct, forfeit | FIN-006 | 3-4
T-16.4 | EP-16 | Revenue recognition on return and line separation | FIN-004 | 3-4
T-16.5 | EP-16 | Deposit settlement UI tied to return; cancellation refund policy | FIN-007, RENT-017 | 3-4
T-17.1 | EP-17 | Expense CRUD, categories, attachments, links | FIN-008, FIN-009 | 4-5
T-17.2 | EP-17 | Accounts payable: bills, partial payments, aging | FIN-013 | 3-4
T-17.3 | EP-17 | Capex and vehicle acquisition records | FIN-010 | 2-3
T-17.4 | EP-17 | Maintenance and expense link | RENT-026 | 1-2
T-18.1 | EP-18 | Cash and bank accounts, opening balances, transfers | FIN-011 | 2-3
T-18.2 | EP-18 | Bank reconciliation by manual matching | FIN-023 | 3-4
T-19.1 | EP-19 | Trial balance and P&L with drill-down and transaction history | FIN-015, FIN-020 | 3-4
T-19.2 | EP-19 | Cash flow report | FIN-016 | 2-3
T-19.3 | EP-19 | Finance dashboard | FIN-014 | 2-3
T-19.4 | EP-19 | Vehicle profitability, operating cost and ROI | FIN-017, FIN-018, FIN-029 | 4-5
T-19.5 | EP-19 | Utilization per dictionary | FIN-019 | 1-2
T-19.6 | EP-19 | Finance audit trail view and period lock | FIN-021, FIN-024 | 2-3
T-19.7 | EP-19 | Export to CSV and PDF | FIN-022 | 2-3
T-20.1 | EP-20 | Schema: sessions, events, ad spend, channel rules | MKT-004, MKT-011 | 2-3
T-20.2 | EP-20 | track Edge Function: validation, bot filter, throttle, geo and device | MKT-004, MKT-016, MKT-020 | 3-4
T-20.3 | EP-20 | Client session and visitor IDs, first-party event emission | MKT-004 | 2-3
T-20.4 | EP-20 | Channel classifier and settings UI | MKT-011 | 2-3
T-20.5 | EP-20 | Retention jobs | MKT-017 | 1-2
T-21.1 | EP-21 | Meta CAPI and GA4 Measurement Protocol function with deduplication and consent | MKT-009 | 3-4
T-21.2 | EP-21 | Emit conversion events on confirmation and payment | MKT-009 | 1-2
T-22.1 | EP-22 | Marketing dashboard: visitors, leads, bookings, conversion, channels | MKT-010 | 4-5
T-22.2 | EP-22 | Spend entry, cost per lead and per booking | MKT-012, MKT-013 | 2-3
T-22.3 | EP-22 | Revenue by source with coverage | MKT-014 | 2-3
T-22.4 | EP-22 | Landing page and campaign performance tables | MKT-015 | 1-2
T-22.5 | EP-22 | Tracking QA panel | MKT-018 | 1-2
T-23.1 | EP-23 | Metrics dictionary views and date and timezone handling | DASH-002, DASH-004 | 3-4
T-23.2 | EP-23 | Integrated dashboard UI | DASH-001 | 3-4
T-23.3 | EP-23 | Funnel view | DASH-003 | 2-3
T-24.1 | EP-24 | WhatsApp message templates in admin | INT-001 | 1-2
T-24.2 | EP-24 | Staff email notification | INT-003 | 1-2
T-24.3 | EP-24 | In-app notifications | PLAT-007 | 2-3
T-24.4 | EP-24 | Payment verification queue workflow | INT-007 | 2-3
T-24.5 | EP-24 | CSV exports | PLAT-008 | 1-2
T-24.6 | EP-24 | Domain events outbox | PLAT-006 | 2-3
T-25.1 | EP-25 | Complete functional and integration suites; Playwright booking journey | | 4-6
T-25.2 | EP-25 | Security review and privacy procedures | SEC-008, SEC-006 | 3-4
T-25.3 | EP-25 | Concurrency, pricing and finance reconciliation regression suites | | 3-4
T-25.4 | EP-25 | Performance, accessibility and browser matrix | NFR-001, NFR-002, NFR-003, NFR-004 | 3-4
T-25.5 | EP-25 | Analytics event validation against the tracking plan | | 1-2
T-25.6 | EP-25 | Backup restore drill, runbooks, observability and alerts | PLAT-009, PLAT-010, NFR-006 | 2-3
T-26.1 | EP-26 | UAT plan, seeded scenarios, fix cycle | | 4-6
T-26.2 | EP-26 | Production deployment, DNS, environment cutover, launch checklist | | 1-2
T-26.3 | EP-26 | Launch monitoring and two-week hypercare | | 2-3
T-27.1 | EP-27 | Weekday and weekend and special-date pricing | RENT-029, RENT-030 | 4-6
T-27.2 | EP-27 | Promo codes | RENT-031 | 3-4
T-27.3 | EP-27 | WhatsApp Business API automation | INT-002 | 4-6
T-27.4 | EP-27 | Google Calendar ICS feed | INT-004 | 2-3
T-27.5 | EP-27 | Ad platform spend imports and Search Console | MKT-019, MKT-021 | 4-6
T-27.6 | EP-27 | Consolidated reporting API | INT-005 | 3-5
T-27.7 | EP-27 | SSO or unified business selector | INT-006 | 3-5
T-27.8 | EP-27 | Depreciation and tax treatment | FIN-027, FIN-028 | 3-5
T-27.9 | EP-27 | Partner vehicles, driver management, identity documents | RENT-032, RENT-035, RENT-033 | 6-10
T-27.10 | EP-27 | Multiple pages and campaign variants | WEB-022 | 3-4
"""

# TC id | epic | description | reqs
TESTS = """
TC-01-1 | EP-01 | CI rebuilds the database from migrations and runs the suite | PLAT-005, PLAT-004
TC-01-2 | EP-01 | A planted fake secret and a vulnerable dependency fail CI | SEC-002, SEC-007
TC-01-3 | EP-01 | Security header scan of the preview deployment | SEC-005
TC-01-4 | EP-01 | Spike S-1: HTML contains hero and meta; budgets measured | WEB-016, NFR-001
TC-02-1 | EP-02 | Sign-up endpoint rejected; invited user can sign in; reset flow works | AUTH-001, AUTH-004
TC-02-2 | EP-02 | Role x table x operation matrix as anon, each role and a non-staff user | AUTH-002, AUTH-003, SEC-001
TC-02-3 | EP-02 | Deactivated user loses access; last owner cannot be removed | AUTH-006, AUTH-007
TC-02-4 | EP-02 | Owner without MFA cannot reach admin data when enforced | AUTH-005
TC-03-1 | EP-03 | Navigation shows only permitted items per role; selector lists businesses | PLAT-002
TC-03-2 | EP-03 | Settings change applies without deployment and is audited | PLAT-003
TC-03-3 | EP-03 | UPDATE and DELETE on audit_log denied to every role including owner | PLAT-001
TC-04-1 | EP-04 | Invalid section content rejected; malicious HTML inert | WEB-001, WEB-004, WEB-018
TC-04-2 | EP-04 | Each MVP section type renders from content in editor preview and public | WEB-021, WEB-003
TC-04-3 | EP-04 | Promotion appears at start and hides at end | WEB-009
TC-04-4 | EP-04 | Section add, duplicate, reorder, soft-delete persist | WEB-002
TC-05-1 | EP-05 | Wrong type and oversize rejected; accepted images resized | WEB-005
TC-05-2 | EP-05 | URL import rejects private IPs, redirects to private IPs, non-images, non-HTTPS | WEB-006
TC-05-3 | EP-05 | In-use media cannot be deleted without warning | WEB-017
TC-06-1 | EP-06 | Draft never visible publicly; preview requires auth | WEB-010
TC-06-2 | EP-06 | Publish visible within 60 seconds; rollback restores prior version | WEB-011
TC-06-3 | EP-06 | Change indicator accurate; discard restores live version | WEB-019
TC-07-1 | EP-07 | Raw HTML contains title, description, OG and hero | WEB-012, WEB-016
TC-07-2 | EP-07 | Robots, sitemap and 404; previews are noindex | WEB-020
TC-07-3 | EP-07 | Changing WhatsApp number updates all CTAs after publish | WEB-013
TC-07-4 | EP-07 | Lighthouse mobile budgets on reference profile | WEB-014
TC-08-1 | EP-08 | No analytics requests or cookies before consent; revocation works | MKT-006, MKT-001, MKT-002
TC-08-2 | EP-08 | UTM and click IDs persist across pages in a session | MKT-003
TC-08-3 | EP-08 | Unknown event names or properties rejected | MKT-005
TC-09-1 | EP-09 | Two identical models are two records; plate unique; internal fields absent from public API | RENT-001, RENT-002
TC-09-2 | EP-09 | Unpublish removes car from catalog after refresh | WEB-007
TC-09-3 | EP-09 | Modal opens by click and URL hash; keyboard operable | WEB-008
TC-09-4 | EP-09 | Image reorder and cover persist | RENT-003
TC-10-1 | EP-10 | Tier boundary tests; overlapping or gapped tiers rejected | RENT-007
TC-10-2 | EP-10 | Quote golden files for self-drive, with-driver, tiers, delivery | RENT-008, RENT-027
TC-10-3 | EP-10 | With-driver-only vehicle never offers self-drive; no-service vehicle cannot publish | RENT-004, RENT-005
TC-10-4 | EP-10 | Price edit does not change existing booking totals; override audited | RENT-006, RENT-009
TC-11-1 | EP-11 | Overlapping insert fails under 20 parallel sessions | RENT-018
TC-11-2 | EP-11 | Public availability returns ranges only and matches blocks | RENT-010
TC-11-3 | EP-11 | Hold expiry via sweep and via lazy release; extension capped | RENT-015
TC-11-4 | EP-11 | Maintenance block overlapping a confirmed booking is rejected or resolved explicitly | RENT-012
TC-11-5 | EP-11 | Calendar shows each block kind; pending requests shown non-blocking | RENT-011
TC-12-1 | EP-12 | Full transition matrix: legal pass, illegal fail | RENT-014
TC-12-2 | EP-12 | Request creates no block; duplicate submit creates one request; spam throttled | RENT-013, SEC-004
TC-12-3 | EP-12 | Parallel confirmations of overlapping dates give exactly one success | RENT-016
TC-12-4 | EP-12 | Reschedule is atomic | RENT-034
TC-12-5 | EP-12 | Booking list filters and detail content | RENT-024
TC-12-6 | EP-12 | WhatsApp click creates one lead with code; lead converts keeping attribution | RENT-025, MKT-007, MKT-008
TC-13-1 | EP-13 | Repeat customer deduplicated by phone | RENT-019
TC-13-2 | EP-13 | Direct object URL returns 403; signed URL expires | SEC-003
TC-13-3 | EP-13 | Handover blocked unless confirmed and deposit rule met | RENT-020
TC-13-4 | EP-13 | Late return computes overtime; damage stored as line items | RENT-021, RENT-028
TC-14-1 | EP-14 | Both day rules, buffer and limits behave per specification | RENT-023, NFR-005
TC-14-2 | EP-14 | Overview counts equal list totals | RENT-022
TC-15-1 | EP-15 | Unbalanced entry rejected; update and delete denied | FIN-002
TC-15-2 | EP-15 | Each event type posts expected lines; re-post is idempotent | FIN-003
TC-15-3 | EP-15 | CoA seed complete; system accounts protected | FIN-001, FIN-005
TC-15-4 | EP-15 | CI fails on any reference to the Perkasa Motors project | FIN-026
TC-16-1 | EP-16 | Unverified payment does not post cash; verification does | FIN-012, FIN-025
TC-16-2 | EP-16 | Deposit receipt changes liability only; trial balance proves it | FIN-006
TC-16-3 | EP-16 | Revenue posted at return by line type; deposits absent | FIN-004
TC-16-4 | EP-16 | Settlement and cancellation postings match entered amounts | FIN-007, RENT-017
TC-17-1 | EP-17 | Expense postings balanced; links resolve; receipts private | FIN-008, FIN-009
TC-17-2 | EP-17 | Payables aging matches open bills | FIN-013
TC-17-3 | EP-17 | Capex excluded from operating profit | FIN-010
TC-17-4 | EP-17 | Maintenance and expense navigable both ways | RENT-026
TC-18-1 | EP-18 | Account balance equals ledger sum; transfers net zero | FIN-011
TC-18-2 | EP-18 | Reconciled balance equals statement | FIN-023
TC-19-1 | EP-19 | P&L equals trial balance; drill-down lists sources | FIN-015, FIN-020
TC-19-2 | EP-19 | Opening plus movement equals closing cash | FIN-016
TC-19-3 | EP-19 | Finance dashboard tiles equal ledger queries | FIN-014
TC-19-4 | EP-19 | Per-vehicle totals sum to company totals; ROI and cost per day on seeded data | FIN-017, FIN-018, FIN-029
TC-19-5 | EP-19 | Utilization equals dictionary definition on seeded data | FIN-019
TC-19-6 | EP-19 | Locked period rejects posting; audit view limited to owner and finance | FIN-021, FIN-024
TC-19-7 | EP-19 | Exported totals equal on-screen totals | FIN-022
TC-20-1 | EP-20 | Events persist; bots and staff excluded; throttled | MKT-004, MKT-016
TC-20-2 | EP-20 | Channel mapping matrix | MKT-011
TC-20-3 | EP-20 | Expired raw events purged; no raw IP stored | MKT-017
TC-20-4 | EP-20 | Device and location breakdown with unknown handling | MKT-020
TC-21-1 | EP-21 | CAPI and Measurement Protocol events deduplicated and consent-aware | MKT-009
TC-22-1 | EP-22 | Dashboard numbers equal independent SQL on seeded dataset | MKT-010, MKT-015
TC-22-2 | EP-22 | Cost metrics hidden without spend; never zero | MKT-012, MKT-013
TC-22-3 | EP-22 | Revenue by source shows coverage and unattributed list | MKT-014
TC-22-4 | EP-22 | QA panel shows recent events and errors | MKT-018
TC-23-1 | EP-23 | Tile referencing an unregistered metric fails the test | DASH-001, DASH-002
TC-23-2 | EP-23 | Same period same totals across modules | DASH-004
TC-23-3 | EP-23 | Funnel counts reconcile; limitations text present | DASH-003
TC-24-1 | EP-24 | Templates fill variables and open pre-filled chat | INT-001
TC-24-2 | EP-24 | One email per new request without sensitive payload | INT-003
TC-24-3 | EP-24 | Badge counts equal list totals | PLAT-007
TC-24-4 | EP-24 | Verification queue posts and notifies | INT-007
TC-24-5 | EP-24 | Exports respect role and are audited | PLAT-008
TC-24-6 | EP-24 | Outbox emits each event exactly once; consumers idempotent | PLAT-006
TC-25-1 | EP-25 | Penetration-style checklist; no open high findings | SEC-008, SEC-006
TC-25-2 | EP-25 | Performance, accessibility and browser matrix | NFR-001, NFR-002, NFR-003, NFR-004
TC-25-3 | EP-25 | Restore drill, alert on forced failure | PLAT-009, PLAT-010, NFR-006
TC-27-1 | EP-27 | Re-validate each backlog item against its acceptance criteria when scheduled | RENT-029, RENT-030, RENT-031, RENT-032, RENT-033, RENT-035, INT-002, INT-004, INT-005, INT-006, MKT-019, MKT-021, FIN-027, FIN-028, WEB-022
"""
