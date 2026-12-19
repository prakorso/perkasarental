# Phase 2 — Website Management & CMS

Milestone **M2**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).

**Goal.** The owner can build, preview, publish and roll back the public landing page from the admin without a developer or redeploy.

**Deliverable.** Owner-managed public rental website (vehicle sections go live in Phase 3 when fleet data exists).

**Depends on.** Phase 1; brand assets and copy (D-20).

**Owner decisions required.** D-20 brand, domain and copy; D-14 GA4/GTM/Meta access; D-13 attribution model (for consent and parameters).

**External dependencies.** Domain DNS, GTM/GA4/Meta accounts, Cloudflare Turnstile.

**Technical uncertainties.** Edge injection behaviour with Netlify caching; in-app browser (Instagram/Facebook) rendering.

## Phase exit criteria

- Owner publishes a page edit and sees it live within 60 seconds without a deployment; rollback works.
- Raw HTML of the public page contains published SEO tags and hero content.
- Consent banner and tracking foundation fire no events before consent.

## EP-04 — CMS foundation and section registry

**Features:** Pages, sections, versions data model; Section registry with schemas; MVP section types; Promotions.

**User stories**

- As the owner, I want ready-made section types so that I assemble a page without a developer.
- As a developer, I want to add a new section type by registering a component so that the system grows without redesign.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-04.1 | Schema: pages, sections, publications, promotions, with RLS | WEB-002, WEB-011 | 2–3 |
| T-04.2 | Section registry framework, content schemas, renderer contract, limits | WEB-001, WEB-004 | 2–3 |
| T-04.3 | MVP section types: renderers, editors, safe rich text | WEB-021, WEB-003, WEB-018 | 6–9 |
| T-04.4 | Promotions CRUD and promotions section | WEB-009 | 2–3 |
| | **Epic subtotal** | | **12–18** |

**Epic acceptance criteria**

- Invalid content is rejected by schema
- Promotions appear and expire by date
- No raw HTML can be injected

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-04-1 | Invalid section content rejected; malicious HTML inert | WEB-001, WEB-004, WEB-018 |
| TC-04-2 | Each MVP section type renders from content in editor preview and public | WEB-021, WEB-003 |
| TC-04-3 | Promotion appears at start and hides at end | WEB-009 |
| TC-04-4 | Section add, duplicate, reorder, soft-delete persist | WEB-002 |

## EP-05 — Media management

**Features:** Drag-and-drop upload; Image URL import; Media library.

**User stories**

- As the owner, I want to drag images into the page so that I do not handle file formats.
- As the owner, I want to paste an image URL and see a preview so that I can reuse existing images.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-05.1 | Storage buckets and policies; drag-and-drop upload with resize to WebP | WEB-005 | 3–4 |
| T-05.2 | Image URL import Edge Function (SSRF-safe) with preview | WEB-006 | 2–3 |
| T-05.3 | Media library with in-use protection | WEB-017 | 2–3 |
| | **Epic subtotal** | | **7–10** |

**Epic acceptance criteria**

- Oversized or wrong-type files are rejected
- URL imports are SSRF-safe
- In-use media cannot be deleted silently

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-05-1 | Wrong type and oversize rejected; accepted images resized | WEB-005 |
| TC-05-2 | URL import rejects private IPs, redirects to private IPs, non-images, non-HTTPS | WEB-006 |
| TC-05-3 | In-use media cannot be deleted without warning | WEB-017 |

## EP-06 — Page editor, preview and publishing

**Features:** Section list editor; Draft preview; Publish, unpublish and rollback.

**User stories**

- As the owner, I want to preview changes before publishing so that mistakes never go live.
- As the owner, I want to roll back to a previous version so that a bad edit is a one-click fix.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-06.1 | Page editor: add, edit, soft-delete, duplicate, reorder, visibility | WEB-002 | 4–6 |
| T-06.2 | Draft preview with desktop and mobile toggle | WEB-010 | 2–3 |
| T-06.3 | Publish, unpublish, versions, rollback, change indicator, discard draft | WEB-011, WEB-019 | 3–4 |
| | **Epic subtotal** | | **9–13** |

**Epic acceptance criteria**

- Publish is visible in 60 seconds with no deployment
- Rollback restores the earlier version
- Draft is never publicly visible

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-06-1 | Draft never visible publicly; preview requires auth | WEB-010 |
| TC-06-2 | Publish visible within 60 seconds; rollback restores prior version | WEB-011 |
| TC-06-3 | Change indicator accurate; discard restores live version | WEB-019 |

## EP-07 — Public template, SEO and performance

**Features:** Public one-page template; Edge snapshot delivery; SEO metadata; Contact and WhatsApp configuration.

**User stories**

- As a visitor on a phone, I want the page to load fast and be easy to read so that I can contact the business.
- As the owner, I want SEO and WhatsApp share previews controlled from admin so that my links look professional.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-07.1 | Public site design implementation, responsive templates | WEB-014 | 3–5 |
| T-07.2 | Snapshot delivery: edge function, caching, fallback | WEB-016, WEB-012 | 2–3 |
| T-07.3 | SEO metadata editor and rendering, JSON-LD, robots, sitemap, 404 | WEB-012, WEB-020 | 2–3 |
| T-07.4 | Contact and WhatsApp configuration with CTA link builder | WEB-013 | 1–2 |
| | **Epic subtotal** | | **8–13** |

**Epic acceptance criteria**

- Raw HTML contains SEO tags and hero content
- Performance budgets from spike S-1 met
- WhatsApp CTAs update from settings

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-07-1 | Raw HTML contains title, description, OG and hero | WEB-012, WEB-016 |
| TC-07-2 | Robots, sitemap and 404; previews are noindex | WEB-020 |
| TC-07-3 | Changing WhatsApp number updates all CTAs after publish | WEB-013 |
| TC-07-4 | Lighthouse mobile budgets on reference profile | WEB-014 |

## EP-08 — Tracking foundation

**Features:** Consent banner; GTM, GA4, Meta Pixel; UTM and click ID capture; Typed event taxonomy.

**User stories**

- As the owner, I want tracking in place from the first public day so that historical campaign data is not lost.
- As a visitor, I want to control tracking so that my choice is respected.

**Engineering tasks**

| Task | Description | Requirements | Effort (days) |
|---|---|---|---|
| T-08.1 | Consent banner and consent state module | MKT-006 | 2–3 |
| T-08.2 | GTM, GA4 and Meta Pixel loader with settings-driven IDs | MKT-001, MKT-002 | 1–2 |
| T-08.3 | UTM and click ID capture with first and last touch persistence | MKT-003 | 1–2 |
| T-08.4 | Typed event taxonomy module and dataLayer emission | MKT-005 | 2–3 |
| | **Epic subtotal** | | **6–10** |

**Epic acceptance criteria**

- No tracking before consent
- UTMs persist across the session
- Unknown events are rejected by the taxonomy module

**Test cases**

| Test | Verifies | Requirements |
|---|---|---|
| TC-08-1 | No analytics requests or cookies before consent; revocation works | MKT-006, MKT-001, MKT-002 |
| TC-08-2 | UTM and click IDs persist across pages in a session | MKT-003 |
| TC-08-3 | Unknown event names or properties rejected | MKT-005 |

## Effort summary

| Epic | Name | Days |
|---|---|---|
| EP-04 | CMS foundation and section registry | 12–18 |
| EP-05 | Media management | 7–10 |
| EP-06 | Page editor, preview and publishing | 9–13 |
| EP-07 | Public template, SEO and performance | 8–13 |
| EP-08 | Tracking foundation | 6–10 |
| | **Phase total** | **42–64** |

Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.
