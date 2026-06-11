# AGENTS.md

House rules for the MBS Provider Hub (david.mbsdoc.com).

## Hard rules
- No em dashes anywhere: code, comments, UI copy, README, commit messages, seed data.
  Use commas, colons, periods, or hyphens.
- Vanilla front end. No React, no build step, no runtime JS dependencies on the pages.
  Keep each page under 200KB excluding card images.
- Keep it accessible: cards are real links, focus states stay visible, images carry alt
  text from the title. Target Lighthouse 95+ on performance and accessibility.

## Stack
- Cloudflare Pages serves the static files in `public/`.
- Pages Functions in `functions/` provide the API. State is in D1 (binding `DB`).
  Uploaded images live in R2 (binding `IMAGES`).
- No KV. No external services beyond Google Fonts (CSS only).

## Security model
- The whole subdomain sits behind Cloudflare Access (Zero Trust, email allowlist).
  That is the gate for who can see the hub at all. See the README for setup.
- Write endpoints (POST/PUT/DELETE/upload) require the ADMIN_TOKEN bearer token as a
  second layer. The token is a Pages secret, never committed, never in the client bundle.
  The admin UI keeps it in sessionStorage for the tab session only.
- This hub stores links, not PHI. Do not add PHI here without a separate compliance review.

## API surface
- `GET  /api/links`           public read, active cards ordered by category then sort_order
- `GET  /api/links?all=1`     token, every card including hidden ones (admin)
- `POST /api/links`           token, create
- `PUT  /api/links/:id`       token, partial update
- `DELETE /api/links/:id`     token, delete
- `POST /api/upload`          token, stores an image in R2, returns its /api/image URL
- `GET  /api/image/:key`      public read, streams an image from R2
- `GET  /api/auth`            token, used by the admin login to validate a token

## Adding a field to a card
1. Add the column in `schema.sql` and write a migration for the live DB.
2. Read and write it in `functions/api/links.js` and `functions/api/links/[id].js`.
3. Render it in `public/app.js` (dashboard) and in the editor in `public/admin/admin.js`.
