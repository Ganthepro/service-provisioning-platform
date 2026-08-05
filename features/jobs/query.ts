import { DEFAULT_PAGE_SIZE } from "@/lib/api/queries";
import type { JobQuery } from "@/lib/api/types";
import type { JobFilters } from "@/lib/search-params";

/** Map the URL's list state onto the API's query DTO. */
export function toJobQuery(filters: JobFilters): JobQuery {
  return {
    query: filters.query || undefined,
    type: filters.type || undefined,
    status: filters.status || undefined,
    service: filters.service || undefined,
    targetEnv: filters.targetEnv || undefined,
    sort: filters.sort,
    page: filters.page,
    limit: DEFAULT_PAGE_SIZE,
  };
}
