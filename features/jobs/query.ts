import type { JobListQuery, JobSummary } from "@/lib/api/types";
import type { JobFilters } from "@/lib/search-params";

/**
 * Jobs are fetched a page at a time, but the page is sized to hold the whole
 * collection so the client-side search below sees everything. The live dev API
 * currently holds 25 jobs.
 */
export const JOB_PAGE_SIZE = 50;

/**
 * Map the URL's list state onto the API's query DTO.
 *
 * `filters.query` is deliberately not sent: the server's free-text search
 * returns 0 rows for every value, so search is applied client-side by
 * `searchJobs` below. `serviceName` is exact-match, which is fine for the
 * "All services" dropdown but useless for typing — hence the split.
 */
export function toJobQuery(filters: JobFilters): JobListQuery {
  return {
    type: filters.type || undefined,
    status: filters.status || undefined,
    targetEnv: filters.targetEnv || undefined,
    serviceName: filters.service || undefined,
    sort: filters.sort,
    page: filters.page,
    limit: JOB_PAGE_SIZE,
  };
}

/** Substring search over the fetched page, matching FilterPicker's semantics. */
export function searchJobs(
  jobs: readonly JobSummary[],
  query: string,
): readonly JobSummary[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return jobs;
  return jobs.filter(
    (job) =>
      job.serviceName.toLowerCase().includes(needle) ||
      job.type.toLowerCase().includes(needle) ||
      job.status.toLowerCase().includes(needle),
  );
}
