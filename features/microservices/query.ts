import type { Microservice, MicroserviceListQuery } from "@/lib/api/types";
import type { MicroserviceFilters } from "@/lib/search-params";

/** Sized to hold the whole collection so client-side search sees everything. */
export const MICROSERVICE_PAGE_SIZE = 100;

/**
 * Map the URL's list state onto the API's query DTO.
 *
 * `template` is sent as-is because the API filters on the template **id** and
 * the select supplies one. `filters.query` is not sent — free-text search is
 * broken server-side, and `name` is exact-match — so search runs client-side.
 */
export function toMicroserviceQuery(
  filters: MicroserviceFilters,
): MicroserviceListQuery {
  return {
    template: filters.template || undefined,
    sort: filters.sort,
    page: filters.page,
    limit: MICROSERVICE_PAGE_SIZE,
  };
}

/** Substring search over the fetched page. */
export function searchMicroservices(
  services: readonly Microservice[],
  query: string,
): readonly Microservice[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return services;
  return services.filter(
    (service) =>
      service.name.toLowerCase().includes(needle) ||
      service.template.toLowerCase().includes(needle),
  );
}
