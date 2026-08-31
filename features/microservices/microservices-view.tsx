"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
  Truncate,
} from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { RelativeTime } from "@/components/ui/relative-time";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useJobs } from "@/lib/hooks/use-jobs";
import { useMicroservices } from "@/lib/hooks/use-microservices";
import {
  TEMPLATE_LOOKUP_QUERY,
  useTemplates,
} from "@/lib/hooks/use-templates";
import { USER_LOOKUP_QUERY, useUsers } from "@/lib/hooks/use-users";
import { userLabel } from "@/lib/format";
import type { MicroserviceFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";
import { searchMicroservices, toMicroserviceQuery } from "./query";

const COLUMNS =
  "minmax(150px,1.3fr) minmax(130px,1.2fr) minmax(110px,.9fr) minmax(140px,1.3fr) 92px 26px";
const MIN_WIDTH = 708;

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
const SERVICE_COLUMN_LABELS = [
  "Name",
  "Template",
  "Created by",
  "Last deploy",
  "Repos",
  "",
] as const;

// The DTO carries no createdAt, so there is nothing to order by but the name.
const SORT_OPTIONS = [
  { value: "name", label: "Name A–Z" },
  { value: "-name", label: "Name Z–A" },
];

export function MicroservicesView({
  filters,
}: {
  filters: MicroserviceFilters;
}) {
  const router = useRouter();
  const navigate = useFilterNavigation("/microservices", filters);
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const templates = useTemplates(TEMPLATE_LOOKUP_QUERY);
  const users = useUsers(USER_LOOKUP_QUERY);

  const query = useMicroservices(toMicroserviceQuery(filters));
  const page = query.data;
  const rows = searchMicroservices(query.items, search);

  // `lastDeploy` is a job id. Resolving it gives the deploy's status and age,
  // but not its environment or version: GET /api/jobs returns neither.
  const deploys = useJobs(
    rows.length > 0 ? { type: "deploy", limit: 100, sort: "-createdAt" } : null,
    { poll: false },
  );
  const deployById = new Map(deploys.items.map((job) => [job._id, job]));

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="mb-4 flex flex-wrap items-center gap-[10px]">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name or template"
          aria-label="Search microservices"
          containerClassName="min-w-[240px] flex-1"
        />
        <Select
          ariaLabel="Filter by template"
          value={filters.template}
          onValueChange={(template) => navigate({ template })}
          options={[
            { value: "", label: "All templates" },
            ...templates.items.map((t) => ({
              value: t._id,
              label: t.name,
            })),
          ]}
        />
        <Select
          ariaLabel="Sort microservices"
          value={filters.sort}
          onValueChange={(sort) => navigate({ sort })}
          options={SORT_OPTIONS}
        />
      </div>

      {query.isLoading ? (
        <ListSkeleton rows={7} />
      ) : query.isError ? (
        <ErrorState
          status={query.error?.statusCode ?? "502 Bad Gateway"}
          messages={
            query.error?.messages ?? ["Could not reach the provisioning API."]
          }
          path={query.error?.path ?? "GET /api/microservices"}
          onRetry={query.refetch}
        />
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : page ? (
        <>
          <DataGrid>
            <DataGridHeader
              columns={COLUMNS}
              minWidth={MIN_WIDTH}
              labels={[...SERVICE_COLUMN_LABELS]}
            />
            {rows.map((service) => {
              const deploy = service.lastDeploy
                ? deployById.get(service.lastDeploy)
                : undefined;

              return (
                <DataGridRow
                  key={service._id}
                  columns={COLUMNS}
                  minWidth={MIN_WIDTH}
                  className="py-[14px]"
                  onClick={() =>
                    router.push(`/microservices/${service._id}` as Route)
                  }
                  cells={[
                    {
                      label: SERVICE_COLUMN_LABELS[0],
                      primary: true,
                      content: (
                        <div className="min-w-0">
                          <div className="font-display overflow-hidden text-[15px] font-semibold text-ellipsis whitespace-nowrap">
                            {service.name}
                          </div>
                          <div className="font-mono text-ink-7 mt-[2px] text-[10.5px]">
                            {service._id}
                          </div>
                        </div>
                      ),
                    },
                    {
                      label: SERVICE_COLUMN_LABELS[1],
                      content: (
                        <Truncate className="font-mono text-ink-3 text-xs">
                          {service.template}
                        </Truncate>
                      ),
                    },
                    {
                      label: SERVICE_COLUMN_LABELS[2],
                      content: (
                        <Truncate className="text-ink-2 text-[12.5px]">
                          {userLabel(service.createdBy, users.items)}
                        </Truncate>
                      ),
                    },
                    {
                      label: SERVICE_COLUMN_LABELS[3],
                      content: (
                        <div className="min-w-0">
                          {deploy ? (
                            <>
                              {/* Status and age only: GET /api/jobs returns
                                  neither the environment nor the version. */}
                              <div className="flex items-center gap-[7px] text-[12.5px]">
                                <StatusBadge
                                  status={deploy.status}
                                  className="text-[11px]"
                                />
                              </div>
                              <RelativeTime
                                iso={deploy.createdAt}
                                className="text-ink-5 mt-[3px] block text-[11.5px]"
                              />
                            </>
                          ) : (
                            <span className="text-ink-6 text-[12.5px]">
                              never deployed
                            </span>
                          )}
                        </div>
                      ),
                    },
                    {
                      label: SERVICE_COLUMN_LABELS[4],
                      content: (
                        <div className="flex gap-[6px]">
                          <RepoChip label="src" present={Boolean(service.sourceRepoUrl)} />
                          <RepoChip label="cfg" present={Boolean(service.configRepoUrl)} />
                        </div>
                      ),
                    },
                    {
                      label: SERVICE_COLUMN_LABELS[5],
                      hideOnMobile: true,
                      content: <div className="text-ink-5 text-right text-[15px]">›</div>,
                    },
                  ]}
                />
              );
            })}
          </DataGrid>

          <Pagination
            meta={page.meta}
            rowCount={rows.length}
            onPageChange={(next) => navigate({ page: next })}
          />
        </>
      ) : null}
    </div>
  );
}

/** Presence indicator for a microservice's source / config repositories. */
function RepoChip({ label, present }: { label: string; present: boolean }) {
  return (
    <span
      title={present ? `${label} repository set` : `${label} repository not set`}
      className="font-mono rounded-[var(--radius-chip)] px-[6px] py-[3px] text-[10.5px] font-semibold"
      style={
        present
          ? label === "src"
            ? { color: "var(--color-success-soft)", background: "rgb(62 207 142 / 0.13)" }
            : { color: "var(--color-info-soft)", background: "rgb(86 182 242 / 0.13)" }
          : { color: "var(--color-ink-6)", background: "rgb(255 255 255 / 0.05)" }
      }
    >
      {label}
    </span>
  );
}
