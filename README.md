# Provisioning Console

Operator console for the service provisioning platform: microservices scaffolded
from templates and shipped through Jenkins pipelines (`initialize` / `build` /
`deploy` / `destroy` jobs).

Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind v4.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Current state: UI only

The console is complete, but it talks to **mock Route Handlers**, not the real
NestJS API. Those handlers live under `app/api/(mock)/` and reproduce the real
contract exactly — the same paginated envelope, the same `{ statusCode, message,
path, timestamp }` error shape, the same query params and validation messages.

Switching to the real backend is a two-step change; no UI code is touched:

1. Point `NEXT_PUBLIC_API_BASE_URL` at the real service:
   ```
   NEXT_PUBLIC_API_BASE_URL=https://provisioning.internal/api
   ```
2. Delete `app/api/(mock)/` and `lib/mock/`.

The `(mock)` folder is a route group, so its URLs are already `/api/jobs`,
`/api/microservices`, … — identical to the real API's paths.

The mock also stands in for the Jenkins status callback: a newly triggered job
picks up a build number after ~4s and settles to `success` after ~11s, so the
polling paths are exercised end to end.

## Routes

| Route | Screen |
|---|---|
| `/` | Dashboard — status tiles, recent jobs, jobs by type, failures, template use |
| `/microservices` | List with search, template filter, sort, pagination |
| `/microservices/[id]` | Record + inline repo edit, job history, build/deploy/destroy |
| `/jobs` | Unified list across all four types, with type/status chips and live polling |
| `/jobs/[id]` | Per-type record, Jenkins link, poll banner, delete |
| `/templates` | CRUD list |
| `/users` | CRUD list; also the source for the acting-as picker |
| `/initialize` | Full-page trigger form for `POST /api/jobs/initialize` |

## Architecture

```
app/
  (console)/          route shells — Server Components that read searchParams
  api/(mock)/         mock handlers reproducing the real API contract
components/ui/        design-system primitives
components/layout/    sidebar, page header, acting-as picker
features/             one folder per domain (dashboard, jobs, microservices, …)
lib/api/              typed client, resource methods, TanStack Query options
lib/design/           status / job-type / environment token maps
lib/mock/             fixtures, in-memory store, list semantics
```

**Data flow.** Each route is a Server Component that reads `searchParams`,
prefetches on the server and hands the result to a client feature component as
`initialData`. Those clients use TanStack Query, which gives per-view polling
(`refetchInterval` while any row is `pending`/`running`, stopping once
everything settles), cache invalidation after mutations, and in-flight submit
states.

**URL is the state.** Filters, sort and page live in `searchParams`, so every
view is linkable, refreshable and back-button-correct. Client filter bars only
*write* the URL (via `useRouter().replace()`); they never call
`useSearchParams`, which would impose a Suspense boundary on every list screen.

**Design tokens.** Every colour, radius, font and keyframe from the source
design is declared once in `app/globals.css` under Tailwind v4's `@theme`. The
status / job-type / environment colour maps are typed modules in `lib/design/`
rather than inline styles at call sites.

**Acting as.** The API has no session, but several DTOs need a `createdBy` /
`triggeredBy` / `deployedBy` user id. The header carries an "acting as" picker
sourced from `GET /api/users` and persisted to `localStorage`; forms read from
it instead of asking for an ObjectId.

## Development affordances

- The sidebar's **List state** panel (development builds only) forces any list
  screen into its loading, empty or error rendering via `?state=`.
- `pnpm lint` — ESLint, including the React Compiler rules Next 16 ships.
- `pnpm build` — production build; this is the gate that catches a missing
  Suspense boundary around `useSearchParams`.

## Out of scope

Authentication, sessions and protected routes; the Jenkins status-callback
endpoints (`PATCH /api/jobs/<type>/:id/status`, which Jenkins calls, not the
browser); and real-time updates over WebSocket/SSE — the API exposes no push
channel, so polling is the only option.
