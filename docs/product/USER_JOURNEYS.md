# User Journeys

Part of the [PRD](PRD.md) (section 15). Journeys describe intent and failure paths; rules they rely on are defined in PRD section 16 and requirements in the [register](SCOPE_AND_REQUIREMENTS.md). They also form the owner's UAT scenarios (see [ACCEPTANCE_CRITERIA](ACCEPTANCE_CRITERIA.md#uat-scenarios)).

## J1 — Renter requests a booking from a phone

**Actor:** renter (no account). **Requirements:** WEB-007, WEB-008, RENT-008, RENT-010, RENT-013, MKT-003, MKT-007, SEC-004.

1. Arrives from an ad or search; consent banner appears; UTMs captured after consent.
2. Browses the vehicle grid; opens a vehicle modal (deep link works); sees enabled services and prices.
3. Chooses service and dates; busy dates are disabled; sees an **estimated** server quote and deposit.
4. Taps Book; fills name, WhatsApp number, locations, notes; accepts consent.
5. Receives a reference and a WhatsApp link prefilled with the reference. The page states "request received, not yet confirmed".

*Failures:* dates taken meanwhile → readable message and fresh availability; spam suspected → challenge; server down → WhatsApp fallback message; double tap → one request. A request creates **no** block.

## J2 — Renter contacts via WhatsApp; staff convert the lead

**Requirements:** MKT-007, RENT-025, MKT-008.

1. Renter taps a WhatsApp CTA; a lead with a code is recorded; the message contains the code.
2. Staff receive the message, search the lead code, and see source and campaign.
3. Staff create a booking from the lead (or manually); attribution is carried over.

*Failure:* message without code → manual booking with source "unknown", reported as unattributed.

## J3 — Staff place a hold and confirm

**Requirements:** RENT-011, RENT-015, RENT-016, RENT-018, RENT-024.

1. Staff open the request; the calendar shows other pending requests as non-blocking overlays.
2. Staff place a hold (default duration shown); the dates are now blocked for others.
3. Customer sends payment proof; staff record it; finance verifies.
4. Staff confirm; the hold converts to a confirmed block; other overlapping requests are flagged for manual handling.

*Failures:* overlap with another hold or booking → readable conflict message; hold expires → booking returns to requested and staff see an in-app notice.

## J4 — Handover and return with deposit settlement

**Requirements:** RENT-020, RENT-021, RENT-028, FIN-006, FIN-007, FIN-004.

1. At pickup, staff record odometer, fuel, checklist and photos (private), confirm deposit received; booking becomes active.
2. At return, staff record condition, extra charges and overtime (suggested by rule, adjustable with reason).
3. Finance settles the deposit: refund, partial deduction or forfeit per policy; revenue is recognized; booking closes.

*Failures:* handover attempted on unconfirmed booking → blocked; late return → overdue indicator on the operations overview.

## J5 — Owner changes price and banner, publishes

**Requirements:** RENT-006, RENT-007, WEB-002, WEB-010, WEB-011.

1. Owner edits a vehicle price or tier; new quotes use it, existing bookings do not change.
2. Owner edits the hero image and headline, previews on mobile and desktop.
3. Owner publishes; the live site updates within about a minute with no deployment.
4. Mistake found → rollback to the previous version.

## J6 — Owner reviews profit per vehicle

**Requirements:** FIN-015, FIN-017, FIN-018, FIN-019, FIN-029.

Owner opens vehicle profitability for a quarter, sorts by profit, drills into one vehicle's revenue, maintenance and fuel lines, and sees utilization and ROI against acquisition cost. Every number links to ledger lines and then to a booking or expense.

## J7 — Owner reviews channel performance

**Requirements:** MKT-010, MKT-011, MKT-013, MKT-014.

Owner opens marketing overview; sees visitors, leads and confirmed bookings by channel with definitions; cost per lead appears only for channels with spend; revenue by source shows attributed coverage and the unattributed remainder.

## J8 — Staff leaves

**Requirements:** AUTH-006, AUTH-007, PLAT-001.

Owner deactivates the user; access ends within one token lifetime; actions remain in the audit log. The system refuses to deactivate the last owner.
