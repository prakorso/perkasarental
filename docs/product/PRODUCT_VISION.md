# Product Vision

Part of the [PRD](PRD.md) (section 3).

## Vision statement

**Garasi Perkasa OS is the single operating system through which the owner runs the entire car rental business**: public website, fleet, prices, bookings, money and marketing, from one admin dashboard.

The owner should never need a developer for routine changes to content, prices, availability rules or configuration. Developers build the platform: reusable section types, templates, integrations and capabilities. The owner operates it.

## Why it is an operating system, not a website

A rental website only collects requests. The business problems sit behind it: which cars are free, what each price should be, whether a deposit is income, which car earns money, which channel brings bookings. Garasi Perkasa OS ties these together so that one chain of data runs from a visitor to a booking to a payment to a ledger entry to a report, and each number on the dashboard can be traced to its source.

## Positioning within Perkasa OS

Perkasa Motors (vehicle trading) and Garasi Perkasa (car rental) are two businesses in one ecosystem. They share a brand and an owner. They do **not** share operations, data or finance. Garasi Perkasa OS may follow the look and navigation of the existing Perkasa Operating System admin for consistency (reference not yet received; D-19), while keeping the public rental site simpler, lighter and focused on booking conversion. Any future combined view is read-only aggregation.

## Design tenets

1. Four modules, one product, one data model.
2. Configure, do not code (prices, rules, content, sections).
3. The server decides; the browser only displays.
4. Requests are not reservations; deposits are not revenue.
5. No number without a definition and a source.
6. Honest about what the data cannot prove (attribution, coverage).
7. Lightweight infrastructure that one person can operate.
8. Secure by default for customer and financial data.

## What success looks like

- The owner publishes a new promotion and changes a price in minutes without a deployment.
- Staff see what is available today without asking in chat, and double bookings cannot occur.
- The owner knows each car's revenue, cost, profit and utilization.
- The owner knows which channels produce confirmed bookings, and how much of that revenue is attributable.
- Finance and customer data are protected by tested access rules.
- The system can later feed a consolidated Perkasa view without merging data.
