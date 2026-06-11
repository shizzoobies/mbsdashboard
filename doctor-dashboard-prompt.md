# Build Prompt: MBS Medical Provider Dashboard

## What you are building

A single-page link dashboard for the provider at MBS Medical, deployed as a subdomain of mbsdoc.com (use `hub.mbsdoc.com`). It is a grid of link cards. Each card has a custom title, description, and image, opens its destination in a new tab, and everything is editable through a built-in admin panel without redeploying.

## Stack (must match existing infrastructure)

- Cloudflare Pages with Pages Functions for the API
- Cloudflare D1 for link storage
- Cloudflare R2 for uploaded card images
- Plain HTML/CSS/JS or Astro, whichever is leaner. No React, no heavy framework. This is a hub page, keep it fast.
- Repo pattern follows the existing mbsmedical project conventions (shizzoobies GitHub org)

## Data model (D1)

Table `links`:

| column | type | notes |
|---|---|---|
| id | INTEGER PK AUTOINCREMENT | |
| title | TEXT NOT NULL | card title |
| description | TEXT | one or two lines under the title |
| url | TEXT NOT NULL | destination, opens in new tab |
| image_url | TEXT | R2 public URL or external URL |
| category | TEXT | optional grouping, e.g. Clinical, Pharmacy, Admin, Comms |
| sort_order | INTEGER DEFAULT 0 | manual ordering within category |
| is_active | INTEGER DEFAULT 1 | soft hide without deleting |
| created_at | TEXT | ISO timestamp |
| updated_at | TEXT | ISO timestamp |

Seed the table with placeholder rows for these (real URLs will be filled in later via admin):

1. Practice Better (EHR / scheduling)
2. Fullscript (supplements)
3. Pharmacy Pricing Tool (tools.mbsdoc.com)
4. Google Workspace (Gmail)
5. Google Drive (clinic documents)
6. Twilio / phone screening dashboard
7. mbsdoc.com (public site)
8. Lab portal (placeholder)

## Dashboard page (public-facing to the provider, but access controlled)

- Responsive card grid: 3 to 4 columns desktop, 2 tablet, 1 mobile
- Each card: image on top (16:9, object-fit cover, graceful fallback to a colored initial tile if no image), title, description, subtle hover lift, entire card is the click target
- Cards grouped by category with a small section header when categories exist; ungrouped renders as one grid
- A small search/filter input at the top that filters cards by title and description as you type
- Clean clinical aesthetic: white/light background, generous spacing, the MBS Medical look from mbsdoc.com (pull brand colors from the existing site). No clutter, this is used many times a day.
- Last-updated nothing, no analytics, no cookies. Static feel, instant load.

## Admin panel

- Route: `/admin`
- Auth: simple bearer token pattern matching the existing tools.mbsdoc.com approach. Token stored as a Cloudflare environment secret (`ADMIN_TOKEN`). Login form stores the token in sessionStorage, every API call sends it in the Authorization header, server validates on every request. No token in the client bundle.
- CRUD for links: add, edit, delete, toggle active, reorder (drag handle or up/down buttons writing sort_order)
- Image handling: two options per link, paste an external image URL OR upload a file. Uploads go to R2 via a Pages Function, resized/limited to 800px wide max and 500KB, returns the public URL into image_url
- Category field is free text with a datalist of existing categories
- Inline preview of the card while editing so the title/description/image can be checked before saving

## API (Pages Functions)

- `GET /api/links` public-read for the dashboard, returns active links ordered by category then sort_order
- `POST /api/links`, `PUT /api/links/:id`, `DELETE /api/links/:id` token-protected
- `POST /api/upload` token-protected, handles R2 upload
- All writes update `updated_at`

## Access control for the dashboard itself

The dashboard contains no PHI, only links, but it should not be wide open. Put the whole subdomain behind Cloudflare Access (Zero Trust) with an email allowlist policy. Include setup instructions in the README for adding the Access application and allowlisting the two clinic emails. Do not build custom login for the dashboard view, Cloudflare Access handles it; the admin token is a second layer only for write operations.

## Deployment

- New Cloudflare Pages project bound to the repo, custom domain `hub.mbsdoc.com`
- Include `wrangler.toml` with D1 and R2 bindings, the D1 schema migration file, and a seed script
- README with exact commands: create D1 database, run migration, create R2 bucket, set ADMIN_TOKEN secret, add custom domain, configure Cloudflare Access

## Constraints

- No em dashes anywhere: not in code comments, UI copy, README, commit messages, or seed data. Use commas, colons, or periods instead.
- No external JS dependencies on the dashboard page beyond what is strictly needed. Vanilla preferred.
- Keep total page weight under 200KB excluding card images.
- Lighthouse 95+ on performance and accessibility. Cards must be keyboard navigable with visible focus states and proper alt text from the title field.

## Acceptance criteria

1. Visiting hub.mbsdoc.com (behind Cloudflare Access) shows the seeded card grid
2. /admin with the correct token can add a link with an uploaded image and it appears on the dashboard immediately, no redeploy
3. Reordering and category grouping work
4. Search filters cards live
5. Site works on iPhone (the clinic runs on iPhones via MDM)
