"use client";

import { useQuery } from "@tanstack/react-query";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { EnvironmentDot } from "@/components/ui/badge";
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
import {
  jobListOptions,
  microserviceListOptions,
  templateLookupOptions,
  userLookupOptions,
} from "@/lib/api/queries";
import type {
  DeployJobDto,
  MicroserviceResponseDto,
  Paginated,
} from "@/lib/api/types";
import type { SerializedApiError } from "@/lib/api/server";
import { userLabel } from "@/lib/format";
import type { ListState, MicroserviceFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";
import { toMicroserviceQuery } from "./query";

const COLUMNS =
  "minmax(150px,1.3fr) minmax(130px,1.2fr) minmax(110px,.9fr) minmax(140px,1.3fr) 92px 26px";
const MIN_WIDTH = 708;

const SORT_OPTIONS = [
  { value: "-createdAt", label: "Newest first" },
  { value: "createdAt", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "-name", label: "Name Z–A" },
];

export function MicroservicesView({
  filters,
  listState,
  initialData,
  initialError,
}: {
  filters: MicroserviceFilters;
  listState: ListState;
  initialData?: Paginated<MicroserviceResponseDto>;
  initialError?: SerializedApiError;
}) {
  const router = useRouter();
  const navigate = useFilterNavigation("/microservices", filters, {
    state: listState === "loaded" ? undefined : listState,
  });
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const templates = useQuery(templateLookupOptions());
  const users = useQuery(userLookupOptions());

  const query = useQuery({
    ...microserviceListOptions(toMicroserviceQuery(filters)),
    initialData,
  });
  const page = query.data;

  // `lastDeploy` is a job id, so resolve the deploy jobs in one extra read
  // rather than one request per row.
  const deploys = useQuery({
    ...jobListOptions({ type: "deploy", limit: 100, sort: "-createdAt" }),
    enabled: (page?.data.length ?? 0) > 0,
  });
  const deployById = new Map(
    (deploys.data?.data ?? [])
      .filter((job): job is DeployJobDto => job.type === "deploy")
      .map((job) => [job._id, job]),
  );

  const showLoading = listState === "loading" || (query.isPending && !page);
  const showError =
    listState === "error" || Boolean(query.error) || Boolean(initialError && !page);
  const showEmpty = listState === "empty" || page?.data.length === 0;

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="mb-4 flex flex-wrap items-center gap-[10px]">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search microservices by name"
          aria-label="Search microservices"
          containerClassName="min-w-[240px] flex-1"
        />
        <Select
          ariaLabel="Filter by template"
          value={filters.template}
          onValueChange={(template) => navigate({ template })}
          options={[
            { value: "", label: "All templates" },
            ...(templates.data?.data ?? []).map((t) => ({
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

      {showLoading ? (
        <ListSkeleton rows={7} />
      ) : showError ? (
        <ErrorState
          status={initialError?.status ?? "502 Bad Gateway"}
          messages={
            initialError?.messages ?? [
              "Could not reach the provisioning API.",
              "connect ECONNREFUSED — check API_BASE_URL for this environment.",
            ]
          }
          path={initialError?.path ?? "GET /api/microservices"}
          onRetry={() => void query.refetch()}
        />
      ) : showEmpty ? (
        <EmptyState />
      ) : page ? (
        <>
          <DataGrid>
            <DataGridHeader
              columns={COLUMNS}
              minWidth={MIN_WIDTH}
              labels={[
                "Name",
                "Template",
                "Created by",
                "Last deploy",
                "Repos",
                "",
              ]}
            />
            {page.data.map((service) => {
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
                >
                  <div className="min-w-0">
                    <div className="font-display overflow-hidden text-[15px] font-semibold text-ellipsis whitespace-nowrap">
                      {service.name}
                    </div>
                    <div className="font-mono text-ink-7 mt-[2px] text-[10.5px]">
                      {service._id}
                    </div>
                  </div>

                  <Truncate className="font-mono text-ink-3 text-xs">
                    {service.template}
                  </Truncate>

                  <Truncate className="text-ink-2 text-[12.5px]">
                    {userLabel(service.createdBy, users.data?.data ?? [])}
                  </Truncate>

                  <div className="min-w-0">
                    {deploy ? (
                      <>
                        <div className="flex items-center gap-[7px] text-[12.5px]">
                          <EnvironmentDot env={deploy.targetEnv} />
                          <span className="text-ink-2">{deploy.targetEnv}</span>
                          <span className="font-mono text-ink-1 text-xs">
                            {deploy.version}
                          </span>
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

                  <div className="flex gap-[6px]">
                    <RepoChip label="src" present={Boolean(service.sourceRepoUrl)} />
                    <RepoChip label="cfg" present={Boolean(service.configRepoUrl)} />
                  </div>

                  <div className="text-ink-5 text-right text-[15px]">›</div>
                </DataGridRow>
              );
            })}
          </DataGrid>

          <Pagination
            meta={page.meta}
            rowCount={page.data.length}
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
