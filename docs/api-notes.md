# Provisioning API — verified deviations

Every item below was checked against the live dev API at
`https://platform-api-dev.ce-saig.net/api`, with the command that proved it.
The frontend is built around these findings; several of them are the reason
code that looks "wrong" is actually deliberate.

Regenerate the published schema with `pnpm gen:api`. `lib/api/contract.ts`
asserts our hand-written types against it at compile time, so `pnpm build`
fails the day any of this changes.

**The rule the UI follows:** a screen renders every field its response DTO
declares, and nothing else. A field the DTO declares but this particular record
leaves empty (`buildNumber` before Jenkins queues, an unresolvable `createdBy`)
renders `—`. A field the DTO has no place for gets no row, no column and no
placeholder — the API is the source of truth for what the console can show.

---

## 1. `GET /api/jobs` returns base fields only

The per-type fields exist **only** on the `POST /api/jobs/{type}` responses.

```bash
curl -s "$API/api/jobs/6a716a2fa8de6e4e20f6e942"
# {"_id","type","status","serviceName","buildNumber","createdAt","jobUrl"}
# no service, triggeredBy, targetEnv, version, branch, digest, template
```

**Consequence.** `JobSummary` is what any GET returns; `TriggeredJob` is the
POST-only union; `JobView` is the merge the UI renders.

**The UI shows only what the response carries.** The Detail and Triggered-by
columns are gone from the job tables, as is the Detail column in a
microservice's job history — every one of them was built from fields no GET
returns, so they could only ever render a placeholder. In the job-detail record
card, a per-type row is pushed *only when it has a value*, so a job read back
from the API shows the six `JobResponseDto` fields and nothing else, while a job
triggered in this session shows its full record from the `POST` response that
`job.store.ts` kept.

This previously went unnoticed because the old `JobResponseDto` declared the
full union, so TypeScript blessed reads of fields that were always `undefined`.

## 2. Free-text `?query=` is broken on every resource

```bash
curl -s "$API/api/templates?query=coop"        # total 0
curl -s "$API/api/templates?query=coop-nextjs" # total 0  (exact value!)
curl -s "$API/api/users?query=John"            # total 0
curl -s "$API/api/jobs?query=service-provisioning-platform"  # total 0
```

**Consequence.** `query` is absent from every `*ListQuery` type. Search boxes
keep `?query=` in the URL — it stays linkable and back-button-correct — but
filter client-side (`searchJobs`, `searchMicroservices`, …). List limits are
raised above the collection size so a page holds everything: jobs 50,
others 100.

## 3. `?name=` and `?serviceName=` are exact-match

```bash
curl -s "$API/api/microservices?name=service-provisioning-platform"  # total 1
curl -s "$API/api/microservices?name=service-prov"                   # total 0
curl -s "$API/api/microservices?name=platform"                       # total 0
curl -s "$API/api/jobs?serviceName=service-provisioning-platform"    # total 6
curl -s "$API/api/jobs?serviceName=service-prov"                     # total 0
```

**Consequence.** These cannot back a search field — a debounced input would
return nothing on every keystroke until the full name is typed. They are used
only where the value is chosen from a list: the "All services" dropdown on
`/jobs`, and the microservice detail's job history.

## 4. `jobs?service=<id>` matches nothing — filter by `serviceName`

```bash
curl -s "$API/api/jobs?service=6a715cb8a3ab02722d495696"  # total 0
curl -s "$API/api/jobs?serviceName=service-provisioning-platform"  # total 6
```

Same for `?triggeredBy=` and `?version=` — both return 0. All three are absent
from `JobListQuery`.

**Consequence.** `/microservices/[id]` job history is a *dependent* fetch: the
service must resolve before its name is known, which is why `useJobs` accepts
`null` to mean "skip".

## 5. Working filters

```bash
curl -s "$API/api/jobs?type=deploy"          # total 7
curl -s "$API/api/jobs?status=success"       # total 11
curl -s "$API/api/jobs?targetEnv=dev"        # total 7
curl -s "$API/api/jobs?buildNumber=44"       # total 1
curl -s "$API/api/microservices?createdBy=6a5f28aab4deec288545b5ba"  # total 1
curl -s "$API/api/microservices?template=6a7159aea3ab02722d49567a"   # total 1
```

Note `template` takes a template **id**, though the response returns the
template's *name*:

```bash
curl -s "$API/api/microservices?template=coop-nextjs"
# 400 {"message":["template must be a mongodb id"]}
```

## 6. `UserResponseDto` has no `role`

`_id, email, firstname, lastname` only, and `?role=admin` returns 0.

**Consequence.** No `Role` type, no role column, no role filter.

## 7. `MicroserviceResponseDto` has no `createdAt` and no template id

```bash
curl -s "$API/api/microservices/6a715cb8a3ab02722d495696"
# {"_id","name","createdBy","template","sourceRepoUrl","configRepoUrl"}
```

**Consequence.** The record card has no `createdAt` row at all; the sort
dropdown offers name only (there is nothing else to order by); and the dashboard's
"Templates in use" counts by matching `service.template === template.name`,
since there is no id to compare.

## 8. Seven jobs are permanently stuck `pending`/`running`

Aged 24–113 hours at the time of writing, none under 30 minutes. Jenkins'
status callback never fired for them and never will.

**Consequence.** "Poll while any job is live" would poll forever — 720
requests an hour, observing nothing. `isPollable` (in `lib/design/status.ts`)
requires the job to be live **and** younger than `ASSUME_ABANDONED_MS`
(30 min). `isLiveStatus` still drives the badge colour, so a stuck job
correctly renders as `running`.

## 9. Error shapes

400 is an array, and often carries **several messages for one field**:

```bash
curl -s -X POST "$API/api/jobs/build" -H 'content-type: application/json' -d '{}'
# {"statusCode":400,"message":[
#   "microserviceId should not be empty","microserviceId must be a mongodb id",
#   "version must be a string","version should not be empty",
#   "branch should not be empty","branch must be a string"],"path":"/api/jobs/build"}
```

404 and 422 are plain strings (`"Job not found"`, `"Invalid ObjectId"`).

**Consequence.** `ApiError.messages` is always `string[]`. `mapApiError`
joins multiple messages per field rather than overwriting, and `isValidation`
is 400-only — 422 here means a malformed path param, which no form field can
fix. The published spec declares `message: string`, so `contract.ts` asserts
that one type one-way only.

## 10. CORS is open

```bash
curl -sI -X OPTIONS "$API/api/jobs" -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: GET"
# access-control-allow-origin: *
# access-control-allow-methods: GET,POST,PATCH,DELETE,PUT
```

**Consequence.** The browser calls the API directly. No proxy, no rewrites.

## 11. `createdAt` is an ISO string

The OpenAPI example shows `'1785817160509'` (epoch millis as a string), but
the API sends `"2026-08-04T06:14:53.862Z"`. The spec example is wrong; the
formatters in `lib/format.ts` are correct.

## 12. Pod log stream is plain text, not `{ log: string }` JSON

The spec for `GET /api/kubernetes/pods/{namespace}/{podName}/{containerName}/logs`
says: "Each message is `{ log: string }`". Curled against the live local
backend (`Accept: text/event-stream`), the raw bytes are:

```
id: 1
data: 2026-08-26T02:37:38.941513555Z \x1b[32m[Nest] 1  - \x1b[39m...LOG...
data: 2026-08-26T02:37:38.942385508Z \x1b[32m[Nest] 1  - \x1b[39m...LOG...
data: 

id: 2
data: 2026-08-26T02:37:38.942425852Z \x1b[32m[Nest] 1  - \x1b[39m...LOG...
data: 
```

No JSON anywhere — each `data:` line is the raw RFC3339-prefixed log line,
ANSI color codes included, and one SSE event routinely bundles several lines
(the trailing empty `data:` field is the server padding every event, not a
blank log line). Per the SSE spec, the browser's `EventSource` joins an
event's multiple `data:` fields with `\n` before handing it to `onmessage` as
one `event.data` string.

**Consequence.** `lib/hooks/use-pod-logs.ts` splits `event.data` on `\n`,
drops empty lines, and strips ANSI escape sequences (`ANSI_ESCAPE_PATTERN`)
before rendering — it does not `JSON.parse` the payload.

## 13. `GET /api/kubernetes/pods` now supports an exact `serviceName` filter

Added after §12 was written — `?serviceName=` does an **exact** match, not a
prefix match:

```bash
curl -s "$API/api/kubernetes/pods?namespace=dev&serviceName=service-provisioning-platform" \
     | python3 -c 'import json,sys; print([p["name"] for p in json.load(sys.stdin)["data"]])'
# ['service-provisioning-platform-primary-6b7585db89-w69r4']

curl -s "$API/api/kubernetes/pods?namespace=dev&serviceName=service-provisioning-platform-api" \
     | python3 -c 'import json,sys; print([p["name"] for p in json.load(sys.stdin)["data"]])'
# ['service-provisioning-platform-api-primary-5b674665f4-t6h9s']
```

Each query returns only its own service's pod — `service-provisioning-platform`
does **not** also pull in `service-provisioning-platform-api`'s pod, which a
`.startsWith()` prefix match would have done.

**Consequence.** `lib/store/pod.store.ts` sends `serviceName` straight
through to the API instead of walking every page of the namespace and
filtering client-side by name prefix.
