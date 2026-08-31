import { http } from "./client";
import { apiBaseUrl } from "./runtime-config";
import type {
  CreateBuildJobRequest,
  CreateDeployJobRequest,
  CreateDestroyJobRequest,
  CreateInitializeJobRequest,
  CreateMicroserviceRequest,
  CreateTemplateRequest,
  CreateUserRequest,
  CursorPage,
  Environment,
  JobListQuery,
  JobSummary,
  JobView,
  Microservice,
  MicroserviceListQuery,
  Paginated,
  Pod,
  PodListQuery,
  Template,
  TemplateListQuery,
  TriggeredJob,
  UpdateMicroserviceRequest,
  UpdateTemplateRequest,
  UpdateUserRequest,
  User,
  UserListQuery,
} from "./types";

/**
 * One typed method per endpoint.
 *
 * Every DELETE in this API answers 204, and axios surfaces an empty body as
 * `""` rather than `undefined` — so those return `Promise<void>` and discard
 * the response rather than handing back a stray empty string.
 */

interface Options {
  signal?: AbortSignal;
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export const usersApi = {
  list: (query: UserListQuery = {}, { signal }: Options = {}) =>
    http
      .get<Paginated<User>>("/users", { params: query, signal })
      .then((r) => r.data),
  get: (id: string, { signal }: Options = {}) =>
    http.get<User>(`/users/${id}`, { signal }).then((r) => r.data),
  create: (dto: CreateUserRequest) =>
    http.post<User>("/users", dto).then((r) => r.data),
  update: (id: string, dto: UpdateUserRequest) =>
    http.patch<User>(`/users/${id}`, dto).then((r) => r.data),
  remove: async (id: string) => {
    await http.delete(`/users/${id}`);
  },
};

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export const templatesApi = {
  list: (query: TemplateListQuery = {}, { signal }: Options = {}) =>
    http
      .get<Paginated<Template>>("/templates", { params: query, signal })
      .then((r) => r.data),
  get: (id: string, { signal }: Options = {}) =>
    http.get<Template>(`/templates/${id}`, { signal }).then((r) => r.data),
  create: (dto: CreateTemplateRequest) =>
    http.post<Template>("/templates", dto).then((r) => r.data),
  update: (id: string, dto: UpdateTemplateRequest) =>
    http.patch<Template>(`/templates/${id}`, dto).then((r) => r.data),
  remove: async (id: string) => {
    await http.delete(`/templates/${id}`);
  },
};

/* ------------------------------------------------------------------ */
/* Microservices                                                       */
/* ------------------------------------------------------------------ */

export const microservicesApi = {
  list: (query: MicroserviceListQuery = {}, { signal }: Options = {}) =>
    http
      .get<Paginated<Microservice>>("/microservices", { params: query, signal })
      .then((r) => r.data),
  get: (id: string, { signal }: Options = {}) =>
    http
      .get<Microservice>(`/microservices/${id}`, { signal })
      .then((r) => r.data),
  create: (dto: CreateMicroserviceRequest) =>
    http.post<Microservice>("/microservices", dto).then((r) => r.data),
  /**
   * Keyed by **name**, not id — the one route in the API that is. Kept explicit
   * in the method name so callers cannot pass the wrong value.
   */
  updateByName: (name: string, dto: UpdateMicroserviceRequest) =>
    http
      .patch<Microservice>(`/microservices/${encodeURIComponent(name)}`, dto)
      .then((r) => r.data),
  /**
   * Deletes the DB record only and runs no destroy pipeline. The console uses
   * `jobsApi.triggerDestroy` instead; this exists for completeness.
   */
  removeRecord: async (id: string) => {
    await http.delete(`/microservices/${id}`);
  },
};

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

export const jobsApi = {
  /** Returns base fields only — see `JobSummary`. */
  list: (query: JobListQuery = {}, { signal }: Options = {}) =>
    http
      .get<Paginated<JobSummary>>("/jobs", { params: query, signal })
      .then((r) => r.data),
  get: (id: string, { signal }: Options = {}) =>
    http.get<JobView>(`/jobs/${id}`, { signal }).then((r) => r.data),
  /** Removes the audit record only; the Jenkins build history is untouched. */
  remove: async (id: string) => {
    await http.delete(`/jobs/${id}`);
  },

  // The trigger responses are the only place the per-type fields ever appear.
  triggerBuild: (dto: CreateBuildJobRequest) =>
    http.post<TriggeredJob>("/jobs/build", dto).then((r) => r.data),
  triggerDeploy: (dto: CreateDeployJobRequest) =>
    http.post<TriggeredJob>("/jobs/deploy", dto).then((r) => r.data),
  triggerInitialize: (dto: CreateInitializeJobRequest) =>
    http.post<TriggeredJob>("/jobs/initialize", dto).then((r) => r.data),
  triggerDestroy: (dto: CreateDestroyJobRequest) =>
    http.post<TriggeredJob>("/jobs/destroy", dto).then((r) => r.data),
};

/* ------------------------------------------------------------------ */
/* Kubernetes pods                                                     */
/* ------------------------------------------------------------------ */

export const podsApi = {
  /** Cursor-paginated — callers walk it themselves, see `lib/store/pod.store.ts`. */
  list: (query: PodListQuery, { signal }: Options = {}) =>
    http
      .get<CursorPage<Pod>>("/kubernetes/pods", { params: query, signal })
      .then((r) => r.data),

  /**
   * Raw SSE URL for `new EventSource(...)` — axios cannot stream
   * `text/event-stream`, so this is a pure string builder, not an axios call.
   */
  logsUrl: (namespace: Environment, podName: string, containerName: string) =>
    `${apiBaseUrl()}/kubernetes/pods/${namespace}/${encodeURIComponent(podName)}/${encodeURIComponent(containerName)}/logs`,

  /**
   * Not consumed by any UI yet — pod events are out of scope for now.
   * Recorded here so the URL shape lives in one place for whoever builds it.
   */
  eventsUrl: (namespace: Environment, serviceName: string) =>
    `${apiBaseUrl()}/kubernetes/pods/${namespace}/${encodeURIComponent(serviceName)}/events`,
};
