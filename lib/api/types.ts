/**
 * The provisioning API contract.
 *
 * Transcribed from the OpenAPI document at
 * `https://platform-api-dev.ce-saig.net/docs-json` and **corrected against the
 * live API**, which the spec does not describe accurately in a few places.
 * Every deviation is recorded in `docs/api-notes.md` with the curl that proved
 * it. Ids are Mongo ObjectId strings (24 hex chars) everywhere.
 */

export type JobStatus = "pending" | "running" | "success" | "failure";
export type Environment = "dev" | "prod" | "staging";
export type JobType = "deploy" | "build" | "initialize" | "destroy";

/** 24 hex characters. Not enforced by the type, but by the Yup schemas. */
export type ObjectId = string;

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export interface PageMeta {
  total: number;
  pageSize: number;
  currentPage: number;
  nextPage: number | null;
  prevPage: number | null;
  lastPage: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

/**
 * Query params every list endpoint accepts.
 *
 * `query` is deliberately absent: the free-text search is broken server-side
 * and returns 0 rows on every resource for every value, including exact
 * matches. Search is done client-side — see `docs/api-notes.md`.
 */
export interface PaginationQuery {
  page?: number;
  limit?: number;
  /** Mongo-style sort string, e.g. `name` or `-createdAt`. */
  sort?: string;
}

/**
 * The error envelope every failing request returns.
 *
 * The spec declares `message: string`, but 400 responses return an array — and
 * often several entries for the same field. `ApiError` normalises both.
 */
export interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  path: string;
  timestamp: string;
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

/** Note: the API exposes no `role`, despite `GET /api/users` taking one. */
export interface User {
  _id: ObjectId;
  email: string;
  firstname: string;
  lastname: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  firstname: string;
  lastname: string;
}

export type UpdateUserRequest = Partial<CreateUserRequest>;

/** `role` is omitted: the filter returns 0 rows and the DTO carries no role. */
export type UserListQuery = PaginationQuery;

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export interface Template {
  _id: ObjectId;
  name: string;
  repositoryUrl: string;
}

export interface CreateTemplateRequest {
  name: string;
  repositoryUrl: string;
}

export type UpdateTemplateRequest = Partial<CreateTemplateRequest>;

export interface TemplateListQuery extends PaginationQuery {
  /** Exact match only — partial names return 0 rows. */
  name?: string;
}

/* ------------------------------------------------------------------ */
/* Microservices                                                       */
/* ------------------------------------------------------------------ */

/**
 * No `createdAt` and no template id — the API resolves `template` to the
 * template's **name** and returns nothing else about it.
 */
export interface Microservice {
  _id: ObjectId;
  name: string;
  /** User id; the API does not populate it. */
  createdBy: ObjectId;
  /** Job id of the most recent deploy, if any. */
  lastDeploy?: ObjectId;
  /** Already resolved to a name by the API — not an id. */
  template: string;
  sourceRepoUrl?: string;
  configRepoUrl?: string;
}

export interface CreateMicroserviceRequest {
  name: string;
  createdBy: ObjectId;
  /** Template **id**, even though the response returns the name. */
  template: ObjectId;
}

/** The update route requires both URLs together, and is keyed by name. */
export interface UpdateMicroserviceRequest {
  sourceRepoUrl: string;
  configRepoUrl: string;
}

export interface MicroserviceListQuery extends PaginationQuery {
  /** Exact match only — partial names return 0 rows. */
  name?: string;
  createdBy?: ObjectId;
  /** Template **id**; sending a name is rejected with "must be a mongodb id". */
  template?: ObjectId;
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

/**
 * Everything `GET /api/jobs` and `GET /api/jobs/:id` return — and nothing more.
 *
 * This is the important one. The per-type fields (`service`, `triggeredBy`,
 * `targetEnv`, `version`, `branch`, `digest`, `template`) are returned **only**
 * by the `POST /api/jobs/{type}` trigger endpoints; see `TriggeredJob`. Typing
 * the GET response as the full union is what previously made the UI render
 * `undefined` in the Detail and Triggered-by columns — both since removed,
 * along with every other cell that could only ever be empty.
 */
export interface JobSummary {
  _id: ObjectId;
  type: JobType;
  status: JobStatus;
  serviceName: string;
  /** Absent until Jenkins queues the build. */
  buildNumber?: number;
  createdAt: string;
  jobUrl: string;
}

/** Only ever produced by a trigger response. Never by a GET. */
export type TriggeredJob =
  | (JobSummary & {
      type: "deploy";
      service: ObjectId;
      triggeredBy: ObjectId;
      targetEnv: Environment;
      version: string;
      digest: string;
    })
  | (JobSummary & {
      type: "build";
      service: ObjectId;
      version: string;
      branch: string;
    })
  | (JobSummary & {
      type: "initialize";
      service: ObjectId;
      triggeredBy: ObjectId;
      /** Template id. */
      template: ObjectId;
    })
  | (JobSummary & { type: "destroy" });

/**
 * A job as the UI knows it: always the GET fields, plus whatever the trigger
 * response contributed for a job this session created.
 *
 * The extras are spelled out rather than derived from `TriggeredJob`, because
 * `Omit` over a union keeps only the keys every member shares — and `destroy`
 * has no extras, so the derived version silently collapses to `JobSummary`.
 * Every field here is optional by construction: none of them survives a GET.
 */
export interface JobView extends JobSummary {
  /** Microservice id. */
  service?: ObjectId;
  /** User id. */
  triggeredBy?: ObjectId;
  targetEnv?: Environment;
  version?: string;
  branch?: string;
  digest?: string;
  /** Template id. */
  template?: ObjectId;
}

/**
 * Only the filters that actually work.
 *
 * Deliberately absent, all verified to return 0 rows against the live API:
 *   query        free-text search, broken on every resource
 *   service      filtering jobs by microservice id — use `serviceName`
 *   triggeredBy  not stored on the job record
 *   version      not on the base job record
 */
export interface JobListQuery extends PaginationQuery {
  type?: JobType;
  status?: JobStatus;
  targetEnv?: Environment;
  /** Exact match only — partial names return 0 rows. */
  serviceName?: string;
  buildNumber?: number;
}

/* ------------------------------------------------------------------ */
/* Kubernetes pods                                                     */
/* ------------------------------------------------------------------ */

/**
 * `GET /api/kubernetes/pods` is cursor-paginated, unlike every other list
 * endpoint here — see `CursorPage`, not `Paginated`. `phase`/`ready` are
 * kubectl-style free text, not closed enums the API declares — `ready` is
 * "2/2", not a number. There is no container-name field anywhere on this
 * DTO, only `images` — the API gives no way to discover a pod's actual
 * container names.
 */
export interface Pod {
  name: string;
  namespace: string;
  phase: string;
  restarts: number;
  ready: string;
  images: string[];
  serviceName: string;
  nodeName?: string;
  podIP?: string;
  startedAt?: string;
}

export interface CursorPageMeta {
  count: number;
  /** Absent = last page. Tokens expire ~5 min after issue (410 Gone). */
  continue?: string;
  /** Absent means unknown — never treat a missing value as zero. */
  remainingItemCount?: number;
  hasMore: boolean;
}

/** The pagination shape `/kubernetes/pods` actually uses. */
export interface CursorPage<T> {
  data: T[];
  meta: CursorPageMeta;
}

/**
 * `serviceName` does an **exact** server-side match (verified live:
 * `service-provisioning-platform` does not also match
 * `service-provisioning-platform-api`'s pod — see `docs/api-notes.md`).
 * Omit it to list every pod in the namespace. `continue` must be omitted on
 * the first page; a raw page number is rejected with 400.
 */
export interface PodListQuery {
  namespace: Environment;
  limit?: number;
  continue?: string;
  /** Exact match only. */
  serviceName?: string;
}

/* Trigger payloads — one per job type. */

export interface CreateDeployJobRequest {
  targetEnv: Environment;
  /** User id. */
  deployedBy: ObjectId;
  /** Microservice id. */
  service: ObjectId;
  version: string;
  digest: string;
}

export interface CreateBuildJobRequest {
  microserviceId: ObjectId;
  version: string;
  branch: string;
}

export interface CreateInitializeJobRequest {
  serviceName: string;
  templateId: ObjectId;
  /** User id. */
  createdBy: ObjectId;
}

export interface CreateDestroyJobRequest {
  microserviceId: ObjectId;
}
