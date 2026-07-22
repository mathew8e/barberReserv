# AGENTS.md

Context for AI coding agents working in this repo. Read this before making changes.

## What this is

A PoC for a solo barber, built on a shared Cal.com headless backend, with two
independent front ends in one SvelteKit app:

- **`/barber`** — mobile-first barber dashboard (calendar of reservations,
  customer loyalty punch cards, services + availability, profile). Installable
  to the iOS home screen.
- **`/book`** — public customer booking site (service → date/time → confirm).
  Also installable to the iOS home screen, separately from `/barber`.

Both are static SPA routes in the same build; there is no server runtime.

## Stack

- SvelteKit 5 (runes: `$state`, `$derived`, `$effect`, `$props`, `$bindable`) + `@sveltejs/adapter-static` (SPA fallback mode, `webDir`/output = `build/`)
- Tailwind CSS v3 — theme in `tailwind.config.js` (charcoal/pine/wood/brass palette, Fraunces + Inter fonts)
- `lucide-svelte` for icons
- Capacitor (`@capacitor/core`, `@capacitor/ios`) wired via `capacitor.config.json` for an optional native iOS wrap — not required; the PWA path (see below) is the primary "app" delivery mechanism for this PoC
- Deploys to Vercel as a static site — see `vercel.json`

## Key files

| File | Purpose |
|---|---|
| `src/lib/cal.js` | All Cal.com v2 API calls. Falls back to deterministic mock data when `VITE_CALCOM_API_KEY` is unset (`isConfigured` flag). |
| `src/lib/stores.js` | Mock "database" (Svelte stores) for customers, loyalty stamps, mock accounts, barber profile — stands in for Supabase/a real DB. |
| `src/routes/barber/+page.svelte` | Barber dashboard shell + bottom tab nav, switches between 4 view components. |
| `src/lib/components/barber/*.svelte` | One component per tab: `HomeView` (calendar day-picker + that day's reservations), `CustomersView`, `EventsView` (create/edit services + working hours, merged), `ProfileView`. |
| `src/routes/book/+page.svelte` | Public booking wizard (3 steps + success screen). |
| `src/lib/components/book/CalendarGrid.svelte` | Hand-built minimalist month calendar used by the booking wizard. |
| `.env.example` | Documents the real env vars — copy to `.env` to go live against Cal.com. |
| `vercel.json` | `outputDirectory: build`, `framework: null`, SPA catch-all rewrite to `index.html`. |
| `static/manifest-barber.webmanifest`, `static/manifest-book.webmanifest` | Separate PWA manifests per audience — linked conditionally via `<svelte:head>` in each route, not in `app.html`, so the barber and a customer get two distinct installable icons/names/start URLs from one codebase. |

## Cal.com v2 API — hard-won gotchas

These caused real bugs once a live API key was configured (silent infinite
loading, since nothing threw visibly) — don't regress them:

1. **`cal-api-version` header is per-resource, not global.** Each endpoint
   family pins its own version date; sending the wrong one gets silently
   rejected. Current pinned values live in `API_VERSIONS` in `cal.js`:
   `event-types: 2024-06-14`, `slots: 2024-09-04`, `bookings: 2024-08-13`,
   `schedules: 2024-06-11`. If Cal.com bumps these, requests will start
   failing — check their docs before touching this map.
2. **`GET /slots` response shape**: `data.data.slots[dateStr]`, not
   `data.data[dateStr]`.
3. **`GET /schedules/{id}` groups days together**: `availability` is an array
   of `{ days: ["Monday","Tuesday"], startTime, endTime }` groups (already
   `HH:mm` strings, not ISO datetimes), not one entry per day. `cal.js`
   expands this into a flat 7-day list for the UI.
4. **`PATCH /schedules/{id}` wants day *names*** (`Monday`..`Sunday`) in the
   `days` array on write, same as what `GET` returns on read — no numeric
   conversion. (An earlier version of this doc claimed the opposite; the
   live API's `400` validation error is the source of truth here — see
   `CANONICAL_DAY_ORDER` in `cal.js`.)
5. **Every fetch has try/catch with a visible error + Retry button.** Do not
   add a fetch call without one — an uncaught rejection just leaves the UI
   spinning forever with no signal to the user.
6. Services (event types) are fetched **live** from the account via
   `getEventTypes()` — there's no env var for hardcoding a Haircut/Beard
   event-type ID, don't reintroduce one.
7. `VITE_CALCOM_SCHEDULE_ID` defaults to `1`, which is almost certainly wrong
   for a real account. It's the one ID a user does need to set manually
   (`.env.example` explains how to find it).

## Security note (real, not yet fixed)

`VITE_*` env vars are inlined into the public client JS bundle at build time.
This means the Cal.com API key is currently visible to anyone who inspects
network requests / view-source once deployed with real credentials — fine
for a private PoC/demo, **not fine** for a real customer-facing launch. Before
that: move Cal.com calls behind a server-side proxy (e.g. a Vercel serverless
function) that holds the key, and have the client call that instead of
`api.cal.com` directly.

## Deployment

Static export only — `npm run build` outputs a pure client-routed SPA to
`build/` (one `index.html`, no per-route static pages; SvelteKit's client
router handles `/barber` and `/book` navigation after hydration). Deployed
via `vercel` CLI using the root `vercel.json`. After changing any `VITE_*` env
var in Vercel's project settings, a redeploy is required — they're baked in
at build time, not read at runtime.

## PWA / "app" delivery

No native App Store build exists yet. "Installable app" currently means
Safari's Add to Home Screen, backed by the two manifests above plus
`apple-mobile-web-app-*` meta tags and icon set in `src/app.html` /
`static/icons/`. The Capacitor config exists for a future native wrap
(`npx cap add ios` on a Mac with Xcode) but hasn't been scaffolded into the
repo (`ios/` is gitignored) — do that only if the user explicitly asks to go
past the PWA stage.

## Conventions

- Svelte 5 runes throughout, no legacy `export let` / reactive `$:` statements.
- No comments explaining *what* code does — only non-obvious *why* (see the
  Cal.com gotchas above, which is exactly the kind of thing worth a comment).
- Mock data in `cal.js`/`stores.js` should stay realistic enough that the UI
  never needs different code paths for mock vs. live — `isConfigured` is the
  only branch point.
