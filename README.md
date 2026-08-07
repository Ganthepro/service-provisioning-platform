# Provisioning Console

Operator console for the service provisioning platform: microservices scaffolded
from templates and shipped through Jenkins pipelines (`initialize` / `build` /
`deploy` / `destroy` jobs).

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · axios · zustand ·
Formik + Yup.

## Getting started

```bash
pnpm install
pnpm dev
```

`.env.local` points at the backend:

```
API_BASE_URL=https://platform-api-dev.ce-saig.net/api

# Optional — lists image tags in the deploy dialog. Server-only.
GITHUB_REGISTRY_TOKEN=<PAT with read:packages>
GHCR_OWNER=<GHCR username or org name>
GHCR_OWNER_TYPE=<users or orgs>
```

**Every variable here is read at run time.** None carries a `NEXT_PUBLIC_`
prefix, because Next substitutes those into the browser bundle during
`next build` — the value is then fixed when the image is built and a container's
environment cannot change it. Instead the Node server reads `API_BASE_URL` on
each request and injects it into the HTML
([lib/api/server-config.ts](lib/api/server-config.ts) →
[app/layout.tsx](app/layout.tsx) → [lib/api/runtime-config.ts](lib/api/runtime-config.ts)),
so one image runs against dev, staging or prod purely by changing its
environment. `NEXT_PUBLIC_API_BASE_URL` is still honoured as a build-time
default, but setting it on a container does nothing.

The cost is that no route is statically prerendered: [app/layout.tsx](app/layout.tsx)
calls `connection()` so the environment is read per request rather than frozen
into prerendered HTML. Nothing is lost — every screen fetches its data from the
browser anyway.

CORS is open on the provisioning API, so the browser still calls it directly —
there is no proxy and no server-side data fetching.

The one exception is [app/api/ghcr/versions](app/api/ghcr/versions/route.ts),
which lists the tags published for a service's container image so a deploy is
a choice rather than a typed-from-memory string. It has to run on the server
because reading GHCR needs a token, and a `NEXT_PUBLIC_` variable is served to
every browser that loads the console. It mirrors the Active Choices script the
Jenkins deploy job uses: page through
`/users/{owner}/packages/container/{package}/versions?per_page=100` and flatten
`metadata.container.tags`. Picking a tag also fills in the digest, since the
same response carries both. Leave `GITHUB_REGISTRY_TOKEN` unset and the field
degrades to a plain text input.

## Routes

| Route | Screen |
|---|---|
| `/` | Dashboard — status tiles, recent jobs, jobs by type, failures, template use |
| `/microservices` | List with filter, template select, sort, pagination |
| `/microservices/[id]` | Record + inline repo edit, job history, build/deploy/destroy |
| `/jobs` | Unified list across all four types, type/status chips, live polling, multi-select bulk delete |
| `/jobs/[id]` | Per-type record, Jenkins link, poll banner, delete |
| `/templates` | CRUD list |
| `/users` | CRUD list; also the source for the acting-as picker |
| `/initialize` | Full-page trigger form for `POST /api/jobs/initialize` |

## Architecture

```
app/(console)/     route shells — Server Components that parse searchParams
components/ui/     design-system primitives
components/form/   Formik adapters (TextField, PickerField, RadioGroupField)
components/layout/ sidebar, page header, acting-as picker, store lifecycle
features/          one folder per domain (dashboard, jobs, microservices, …)
lib/api/           axios client, typed endpoints, request/response interfaces
lib/store/         zustand stores + the shared fetch engine
lib/hooks/         useJobs/useJob, useMicroservices/useMicroservice, useUsers, …
lib/design/        status / job-type / environment token maps
```

**Data flow.** Route pages are Server Components that only parse `searchParams`
and render a client view. Views call a per-resource hook, which subscribes to a
zustand store; the store is fed by a *channel* — a small engine in
[lib/store/channel.ts](lib/store/channel.ts) that handles the parts every
resource shares:

- **De-duplication** — two components mounting the same query produce one
  request. Verified: loading `/jobs` mounts the list *and* four sidebar lookups
  and issues exactly five requests, one per distinct key.
- **Abort** — changing a filter cancels the superseded request, and a
  cancellation never becomes an error state.
- **Polling** — chained `setTimeout` (never `setInterval`, so a slow response
  cannot stack requests), stopping when nothing is live, on error, and on a
  hidden tab.

Hooks take `null` to mean "skip", which is what makes dependent fetches
expressible: `/microservices/[id]` cannot ask for a service's job history until
the service resolves, because the API filters that by name, not id.

**No `useState` in the data hooks.** They subscribe in an effect and read
through zustand's `useSyncExternalStore`. This repo's ESLint has
`react-hooks/set-state-in-effect` as an *error*, and mirroring store data into
local state trips it immediately.

**Selector rule.** A selector returns either a value already in the store or a
frozen module constant (`idleOf()`, `EMPTY_LIST`). Returning a fresh object
literal makes React see a changed snapshot on every check and spin forever.

**Forms.** Formik + Yup, with schemas worded exactly like the server's
class-validator messages so client and server validation are indistinguishable.
A server 400 is split by `mapApiError`: messages whose first word names a form
field land on that field (joined, since the API sends several per field), and
the rest fall through to the form-level panel.

**What the screens show.** Each view renders every field its response DTO
declares and nothing else. `—` means a declared field this record left empty
(`buildNumber` before Jenkins queues it); a field the DTO has no place for gets
no row and no column at all, rather than a column of em dashes.

## Type safety

Request and response interfaces are hand-written in
[lib/api/types.ts](lib/api/types.ts) — better names, narrower unions, and the
corrections in [docs/api-notes.md](docs/api-notes.md). To stop them drifting:

```bash
pnpm gen:api    # regenerates lib/api/schema.d.ts from the published OpenAPI
```

[lib/api/contract.ts](lib/api/contract.ts) asserts every hand-written type
against that schema. It emits no runtime code — `tsc` is the test — so the build
fails the day the backend changes shape. That matters: the previous types
declared fields on `GET /api/jobs` the endpoint has never returned, and nothing
caught it.

## Known API gaps

Recorded in full, with the `curl` that proved each one, in
[docs/api-notes.md](docs/api-notes.md). The short version:

- `GET /api/jobs` returns **base fields only** — no `service`, `triggeredBy`,
  `targetEnv`, `version`, `branch`, `digest` or `template`. Those come back only
  from the `POST` trigger endpoints, so the console caches trigger responses and
  shows those rows only for a job it triggered itself.
- `?query=` free-text search returns 0 rows on every resource; `?name=` and
  `?serviceName=` are exact-match. Search is therefore client-side, over a page
  sized to hold the whole collection.
- `jobs?service=<id>`, `?triggeredBy=` and `?version=` all return 0 — job
  history filters by `serviceName`.
- Users have no `role`; microservices have no `createdAt` and no template id.
- Several jobs are stuck `pending`/`running` for days, so polling requires a
  staleness cutoff or it never stops.

## Development affordances

- `pnpm lint` — ESLint, including the React Compiler rules Next 16 ships.
- `pnpm build` — production build; also the gate that catches a missing Suspense
  boundary around `useSearchParams`.

## Out of scope

Authentication, sessions and protected routes; the Jenkins status-callback
endpoints (`PATCH /api/jobs/<type>/:id/status`, which Jenkins calls, not the
browser); and real-time updates over WebSocket/SSE — the API exposes no push
channel, so polling is the only option.
