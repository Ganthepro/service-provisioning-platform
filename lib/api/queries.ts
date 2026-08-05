import { queryOptions } from "@tanstack/react-query";
import { jobsApi, microservicesApi, templatesApi, usersApi } from "./resources";
import type {
  JobQuery,
  JobResponseDto,
  MicroserviceQuery,
  Paginated,
  TemplateQuery,
  UserQuery,
} from "./types";
import { isLiveStatus } from "@/lib/design/status";

/** How often live (`pending`/`running`) rows are refetched. */
export const POLL_INTERVAL_MS = 5_000;

/**
 * Query keys are structured most-general → most-specific so a mutation can
 * invalidate a whole resource with one prefix.
 */
export const queryKeys = {
  users: ["users"] as const,
  userList: (query: UserQuery) => ["users", "list", query] as const,
  templates: ["templates"] as const,
  templateList: (query: TemplateQuery) => ["templates", "list", query] as const,
  microservices: ["microservices"] as const,
  microserviceList: (query: MicroserviceQuery) =>
    ["microservices", "list", query] as const,
  microservice: (id: string) => ["microservices", "detail", id] as const,
  jobs: ["jobs"] as const,
  jobList: (query: JobQuery) => ["jobs", "list", query] as const,
  job: (id: string) => ["jobs", "detail", id] as const,
};

/** Every list endpoint's `limit` when the caller does not pick one. */
export const DEFAULT_PAGE_SIZE = 10;

/** A page of jobs is "live" while any row is still awaiting Jenkins. */
export function hasLiveJob(page: Paginated<JobResponseDto> | undefined) {
  return page?.data.some((job) => isLiveStatus(job.status)) ?? false;
}

export function countLiveJobs(page: Paginated<JobResponseDto> | undefined) {
  return page?.data.filter((job) => isLiveStatus(job.status)).length ?? 0;
}

/* ------------------------------------------------------------------ */
/* Options factories                                                   */
/* ------------------------------------------------------------------ */

export const userListOptions = (query: UserQuery = {}) =>
  queryOptions({
    queryKey: queryKeys.userList(query),
    queryFn: () => usersApi.list(query),
  });

export const templateListOptions = (query: TemplateQuery = {}) =>
  queryOptions({
    queryKey: queryKeys.templateList(query),
    queryFn: () => templatesApi.list(query),
  });

export const microserviceListOptions = (query: MicroserviceQuery = {}) =>
  queryOptions({
    queryKey: queryKeys.microserviceList(query),
    queryFn: () => microservicesApi.list(query),
  });

export const microserviceOptions = (id: string) =>
  queryOptions({
    queryKey: queryKeys.microservice(id),
    queryFn: () => microservicesApi.get(id),
  });

/**
 * Job lists poll only while something is in flight, and stop the moment every
 * row has settled — the API exposes no push channel, so this is the only way
 * to see a status change.
 */
export const jobListOptions = (query: JobQuery = {}) =>
  queryOptions({
    queryKey: queryKeys.jobList(query),
    queryFn: () => jobsApi.list(query),
    refetchInterval: (q) =>
      hasLiveJob(q.state.data) ? POLL_INTERVAL_MS : false,
  });

export const jobOptions = (id: string) =>
  queryOptions({
    queryKey: queryKeys.job(id),
    queryFn: () => jobsApi.get(id),
    refetchInterval: (q) =>
      q.state.data && isLiveStatus(q.state.data.status)
        ? POLL_INTERVAL_MS
        : false,
  });

/** Cheapest possible read of a collection's size, for the sidebar counts. */
export const jobCountOptions = () =>
  queryOptions({
    queryKey: [...queryKeys.jobs, "count"] as const,
    queryFn: () => jobsApi.list({ limit: 1 }),
    staleTime: 15_000,
  });

/** Enough users/services to resolve raw ObjectIds to readable labels. */
export const LOOKUP_LIMIT = 200;

export const userLookupOptions = () =>
  queryOptions({
    queryKey: [...queryKeys.users, "lookup"] as const,
    queryFn: () => usersApi.list({ limit: LOOKUP_LIMIT, sort: "firstname" }),
    staleTime: 60_000,
  });

export const microserviceLookupOptions = () =>
  queryOptions({
    queryKey: [...queryKeys.microservices, "lookup"] as const,
    queryFn: () =>
      microservicesApi.list({ limit: LOOKUP_LIMIT, sort: "name" }),
    staleTime: 30_000,
  });

export const templateLookupOptions = () =>
  queryOptions({
    queryKey: [...queryKeys.templates, "lookup"] as const,
    queryFn: () => templatesApi.list({ limit: LOOKUP_LIMIT, sort: "name" }),
    staleTime: 60_000,
  });
