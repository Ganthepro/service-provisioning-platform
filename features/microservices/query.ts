import { DEFAULT_PAGE_SIZE } from "@/lib/api/queries";
import type { MicroserviceQuery } from "@/lib/api/types";
import type { MicroserviceFilters } from "@/lib/search-params";

/** Map the URL's list state onto the API's query DTO. */
export function toMicroserviceQuery(
  filters: MicroserviceFilters,
): MicroserviceQuery {
  return {
    query: filters.query || undefined,
    template: filters.template || undefined,
    sort: filters.sort,
    page: filters.page,
    limit: DEFAULT_PAGE_SIZE,
  };
}
