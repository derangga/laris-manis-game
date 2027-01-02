# Laris Manis: release plan

Draft 2, 1 January 2027. How the game gets from the repo to players. The stack is in [the tech stack](tech-stack.md).

## 1. Stages

| Stage | Address | Who | Data |
|---|---|---|---|
| Local | `localhost:5173` | You | Local files |
| Preview | One address for each pull request | You and testers | Its own D1, deleted with the pull request |
| Production | `https://larismanis.rangga.site` | Players | The real D1 |

- Alchemy creates each stage from the same `alchemy.run.ts`, with the stage name as input. No stage shares a database or a Room with another.
- A preview uses Google sign-in with its own test client. `/auth/dev` does not exist there.
- A preview shows the label "Uji coba" and tells search engines not to list it.

## 2. From a change to players

```
pull request
  -> CI: lint, types, tests, the size limits, and from step 3 the TLA+ checks
  -> deploy a preview
  -> play stage 1-1 on a real phone
merge to master
  -> CI again
  -> apply D1 migrations, then deploy production
  -> open the game and check the version number in the settings, and the commit in the page
```

- Before a deploy of something players notice, raise `version` in `apps/web/package.json`, run `bun install` for the lockfile, and commit both. Players see it in the settings. Raise the last number for a fix, the middle one for something new, and the first for a game that is very different.
- Two deploys may have the same version. `curl -s https://larismanis.rangga.site | grep -o 'name="build"[^>]*'` prints the commit.
- Only `master` reaches production.
- Production and previews deploy only through the workflows. A deploy from a laptop would bind the local values of its `.env`.
- Migrations only add things, so the old Worker keeps working while the new one starts. See [the database design](database-design.md), section 6.
- **Going back:** deploy the last good commit again. Do not undo a migration. This works because old code can read the newer tables.
- With co-op, do not deploy while many rooms are open. A deploy restarts Rooms. They read their state back, but players see a short pause.

## 3. Secrets

| Secret | Where |
|---|---|
| Cloudflare token for deploys | CI secrets, only for the rights Alchemy needs |
| Google client ID and secret | Worker secrets, different for preview and production |
| Key that signs the sign-in cookie | Worker secret, random, at least 32 bytes |

No secret is in the repo, in `.env.example` or in the client.

### Google sign-in

The account owner makes two OAuth clients in Google Cloud, one for production and one for previews, and adds these repository secrets in GitHub:

| For production | For previews | What it is |
|---|---|---|
| `GOOGLE_CLIENT_ID` | `PREVIEW_GOOGLE_CLIENT_ID` | The client ID |
| `GOOGLE_CLIENT_SECRET` | `PREVIEW_GOOGLE_CLIENT_SECRET` | The client secret |
| `COOKIE_KEY` | `PREVIEW_COOKIE_KEY` | Signs the sign-in cookie. Make one for each with `openssl rand -base64 32`. |

Without them a deploy still works, and Google sign-in answers "try again".

- The redirect address of the production client is `https://larismanis.rangga.site/auth/google/callback`.
- Google takes no wildcard. Add `https://laris-manis-pr-<number>.<subdomain>.workers.dev/auth/google/callback` to the preview client for each preview that must sign in.

### Turn on previews

`.github/workflows/preview.yml` deploys each pull request from this repo as the stage `pr-<number>`, the Worker `laris-manis-pr-<number>`, and removes it when the pull request closes. Pull requests from forks never run it. Until both secrets below are set, it is skipped with a note. It has not run against a real account yet.

The account owner does this once:

1. In the Cloudflare dashboard, open Workers & Pages and choose the account's `workers.dev` subdomain ("Your subdomain", Change), if there is none yet. Preview addresses are `https://laris-manis-pr-<number>.<subdomain>.workers.dev`.
2. Copy the account ID.
3. Under Manage account, Account API tokens, create a token for this one account. The dashboard may write "Write" for "Edit". It needs these rights and no others:
   - Account, **Workers Scripts: Edit**, for the Workers and the domain
   - Account, **Secrets Store: Edit**, for Alchemy's state. "Read" is not enough.
   - Account, **D1: Edit**, for the database of step 2
   - Zone, **Zone: Read**, only for `rangga.site`, so that Alchemy finds the zone of the domain
4. In GitHub, open the repo's Settings, Secrets and variables, Actions. Add the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. No variables are needed.
5. Push to an open pull request, or close and reopen it. Check that the address opens on a phone over mobile data, then close the pull request and check that the address stops working.

Alchemy keeps its state in the Cloudflare account, so the run that removes a stage can find it. The first deploy creates this store by itself: a Worker named `alchemy-state-store` with a Durable Object, and two secrets in the account's Secrets Store. Keep them. Without the state, a preview must be deleted by hand in the dashboard. Do the same for a pull request that was closed while it had merge conflicts and whose address still works.

Anyone who can push a branch to this repo can use the token, because the workflow runs the code of that branch.

### Deploy production

In GitHub, open Actions, Deploy, Run workflow on `master`, when CI is green. `.github/workflows/deploy.yml` never starts by itself. It uses the same two secrets as the previews. It has not run yet. In step 2, give production its own token, because its database then holds data of real players.

## 4. Knowing when something breaks

We watch the server, not the children.

| What | Where | Tell me when |
|---|---|---|
| Worker errors | Cloudflare logs | More than 1% of requests in 10 minutes |
| Results waiting for D1, with co-op | A daily count from Room logs | Any row is older than 1 hour |
| D1 and Durable Object use | Cloudflare usage page | 70% of the free plan in one day |
| The site is down | An outside uptime check on `/` | Two failed checks in a row |

- Errors in the browser are not sent to us in the first version. The settings show the version number, the page has the commit, and the playtest finds the rest. If we add error reports later, they hold only the version, the screen and the error name, and the privacy page must say so.
- No analytics, no ads and no code from other companies.

## 5. Domain, icons and links

- The domain is `larismanis.rangga.site`. The Google sign-in, the cookie, every invite link and the stars saved in each browser depend on it, so do not change it after step 1 is public. Check the name for trademarks first.
- `rangga.site` must be an active zone in the same Cloudflare account, with no CNAME record for `larismanis`. `alchemy.run.ts` connects the domain and Cloudflare makes the DNS record and the certificate.
- Icons: 192 and 512 pixels, one maskable, and 180 pixels for iPhone.
- Link preview: 1200 x 630, the logo, Nenek, Bimo and Tala, and the text "Bantu Nenek jaga warung sambil belajar berhitung."
- The files are `apps/web/public/icons/` and `apps/web/public/link-preview.jpg`, made from the 3D models by `linkpreview.py` and `linkpreview.ts` of [the 3D scripts](../design/3d/warung-look-3/README.md). The preview stays under 300 KB, or a chat app may show no picture. `apps/web/public/screenshots/`, made by `screenshots.mjs`, is for the install screen of Chrome, which warns without them, and for `/tentang`. The preview's address comes from `APP_ORIGIN` at build time.
- Search engines: `apps/web/public/robots.txt` and `sitemap.xml` name the domain, and a new page goes into the sitemap. `/tentang` tells parents and teachers what the game teaches, so change it when a world changes. After the first deploy, add the domain to Google Search Console and submit the sitemap.

## 6. Before each release to the public

Step 1, solo:

- [ ] The World 1 playtest is good enough
- [ ] Works offline after one visit, on Android and iPhone
- [ ] Works with sound off, with reduced motion, and at 640 x 360
- [ ] Privacy page is online. It can be short, because solo stores everything on the device.
- [ ] Name and trademark are checked
- [ ] Domain, icons and link preview are ready

Step 2, sign-in and the cloud save:

- [ ] The owner has approved the terms and the privacy page
- [ ] Sign-in, the terms and the privacy page go out in the same deploy
- [ ] The risk assessment is sent to the ministry, and the result is low
- [ ] Deleting an account works, and is tested
- [ ] `/auth/dev` does not exist in production, and a test proves it
- [ ] Sign-in and the cloud save work on an Android phone and an iPhone, also from the Home Screen

Step 3, co-op:

- [ ] The consent text, the privacy page and the risk assessment cover nicknames, pictures and co-op
- [ ] Deleting a child works, and is tested
- [ ] Two phones finish a shift over mobile data, with one disconnect

## 7. Still open

- Who gets the alerts, and through which app
