# MBS Provider Hub

A fast, single-page link dashboard for the MBS Medical care team, served at
`david.mbsdoc.com`. It is a grid of link cards grouped by category, with a built-in
admin panel for editing everything without a redeploy.

- Static front end in `public/` (vanilla HTML, CSS, JS, no build step).
- API in `functions/` (Cloudflare Pages Functions).
- Links stored in D1, uploaded card images stored in R2.
- The subdomain should sit behind Cloudflare Access (see step 7; not configured yet). Writes need a second-layer admin token.

## Where this lives

- Live now: https://mbsdashboard.pages.dev (production). Custom domain `david.mbsdoc.com` is added in the Cloudflare dashboard (step 6).
- Repo: https://github.com/shizzoobies/mbsdashboard
- Cloudflare resources: Pages project `mbsdashboard`, D1 database `mbsdashboard` (id 23cea59b-38b6-4290-80ce-ad4fa9da3d06), R2 bucket `mbsdashboard-images` (pending: enable R2 on the account, then create the bucket and uncomment the binding in wrangler.toml).
- Admin token: the Pages secret ADMIN_TOKEN, currently a temporary value. Rotate it with `wrangler pages secret put ADMIN_TOKEN --project-name mbsdashboard`, then redeploy.
- Heads up: Cloudflare Access is not configured yet, so the dashboard is publicly viewable. Set it up (step 7) before adding sensitive links or sharing the URL widely.

## Layout

```
public/            static site (the dashboard at /, the admin at /admin)
  index.html       dashboard
  app.js           dashboard logic
  styles.css       shared styles
  favicon.svg
  admin/           admin panel
functions/         Pages Functions (the API)
  _middleware.js   security headers
  lib/auth.js      bearer-token check
  api/             links, upload, image, auth
schema.sql         D1 table
seed.sql           starter cards
wrangler.toml      project config and bindings
```

## One-time setup

You need the Cloudflare CLI. Either install it (`npm i -g wrangler`) or prefix every
command below with `npx`. Sign in once with `wrangler login`.

### 1. Create the D1 database

```
wrangler d1 create mbsdashboard
```

Copy the printed `database_id` into `wrangler.toml` (replace `REPLACE_WITH_D1_DATABASE_ID`).

### 2. Create the schema and seed the starter cards

```
wrangler d1 execute mbsdashboard --remote --file=./schema.sql
wrangler d1 execute mbsdashboard --remote --file=./seed.sql
```

### 3. Create the R2 bucket for uploaded images

```
wrangler r2 bucket create mbsdashboard-images
```

### 4. Create the Pages project and deploy

```
wrangler pages project create mbsdashboard --production-branch main
wrangler pages deploy
```

`wrangler pages deploy` reads `pages_build_output_dir`, the D1 binding, and the R2 binding
from `wrangler.toml`, and bundles `functions/` automatically. The first deploy gives you a
`mbsdashboard.pages.dev` URL to confirm the grid renders.

### 5. Set the admin token

Pick a long random string and store it as a secret on the project:

```
wrangler pages secret put ADMIN_TOKEN --project-name mbsdashboard
```

This token is what you type on the `/admin` login. It is never stored in the repo.

### 6. Add the custom domain

In the Cloudflare dashboard: Workers and Pages, open `mbsdashboard`, Custom domains, then add
`david.mbsdoc.com`. Because mbsdoc.com DNS is already on Cloudflare, the record is created for
you. Wait for it to go active.

### 7. Put the subdomain behind Cloudflare Access

This controls who can open the hub at all.

1. Cloudflare dashboard, Zero Trust, Access, Applications, Add an application.
2. Type: Self-hosted. Application domain: `david.mbsdoc.com`.
3. Add a policy: Action Allow, include Emails, and list the two clinic emails.
4. Save. Now only those emails can reach the hub, and the admin token guards writes on top.

Note: Cloudflare Access cannot protect `*.pages.dev`, only your real domain. Treat the
`mbsdashboard.pages.dev` URL as build-preview only, and do real work on `david.mbsdoc.com`.

## Local development

```
copy .dev.vars.example .dev.vars      (Windows)    or    cp .dev.vars.example .dev.vars
```

Edit `.dev.vars` and set `ADMIN_TOKEN` to any test value. Then seed a local database and run:

```
wrangler d1 execute mbsdashboard --local --file=./schema.sql
wrangler d1 execute mbsdashboard --local --file=./seed.sql
wrangler pages dev
```

Open the printed localhost URL. The dashboard reads the local D1, and `/admin` accepts the
token from `.dev.vars`. Uploaded images go to a local R2 simulator under `.wrangler/`.

## Updating cards

Day to day, nothing here changes. Open `david.mbsdoc.com/admin`, sign in with the admin token,
and add, edit, reorder, hide, or delete cards. Changes are live immediately, no redeploy.

To change the seed defaults for a fresh database, edit `seed.sql`.

## Redeploying the code

After changing anything in `public/` or `functions/`:

```
wrangler pages deploy
```

## Conventions

See `AGENTS.md`. The short version: no em dashes anywhere, vanilla front end, keep it fast
and accessible, links not PHI.
