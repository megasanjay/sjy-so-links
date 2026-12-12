# sjy.so

Personal link shortener and redirector for my apps and repos, served at [sjy.so](https://sjy.so).

- `sjy.so/` redirects to [sanjaysoundarajan.dev](https://sanjaysoundarajan.dev)
- `sjy.so/<slug>` redirects (302) to that link's destination and records a click
- `sjy.so/links` is the logged-in admin page for creating, editing, disabling and deleting links and viewing click stats

Built with Nuxt 4, Nuxt UI, Prisma and Postgres.

## How it works

- **Redirects** are served by [proxy.ts](proxy.ts) on Vercel (Routing Middleware), from a slug map baked in at build time, so they need no database lookup. Slugs that aren't in the map fall through to [server/middleware/redirect.ts](server/middleware/redirect.ts), which looks them up in the database. That covers links added since the last build, and every link on other hosts. Unknown paths get a 404.
- **Rebuilds** are triggered through a Vercel deploy hook when a link is added or deleted, or its slug, destination or enabled state changes. New links work right away; edits and deletions take effect once the deployment finishes. Set `VERCEL_DEPLOY_HOOK_URL` in the Vercel project to turn this on. Without it the map stays empty and every redirect uses the database.
- **Reserved paths** (`links`, `login`, `api`, `_nuxt`, …) are listed in [shared/utils/slug.ts](shared/utils/slug.ts) and can't be used as slugs.
- **Click tracking** stores one `Click` row per redirect, with referrer, user agent, country (from a `CF-IPCountry` header if present) and a salted SHA-256 hash of the IP for unique-visitor counts. Raw IPs are never stored.
- **Auth** is email + password accounts (argon2 password hashes) with sessions from `nuxt-auth-utils`. Each user manages their own links; slugs are unique across everyone. Sign up is controlled by `runtimeConfig.public.enableSignup` in [nuxt.config.ts](nuxt.config.ts) (off by default).

## Development

Requires Node and pnpm (see [mise.toml](mise.toml)) and Docker for Postgres.

```bash
cp .env.example .env
docker compose -f dev-docker-compose.yaml up -d
pnpm install
pnpm prisma:db:push
pnpm dev
```

Set `enableSignup: true` in `nuxt.config.ts`, open <http://localhost:3000/signup> and create an account (then set it back to `false`), then manage links at <http://localhost:3000/links>.
