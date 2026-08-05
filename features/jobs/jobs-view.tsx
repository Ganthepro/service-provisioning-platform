"use client";

import { useQuery } from "@tanstack/react-query";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
  Truncate,
} from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { RelativeTime } from "@/components/ui/relative-time";
import {
  countLiveJobs,
  jobListOptions,
  microserviceLookupOptions,
  POLL_INTERVAL_MS,
  templateLookupOptions,
  userLookupOptions,
} from "@/lib/api/queries";
import type {
  JobResponseDto,
  JobStatus,
  JobType,
  Paginated,
} from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { JOB_TYPES, jobTypeToken } from "@/lib/design/job-type";
import {
  isLiveStatus,
  JOB_STATUSES,
  statusToken,
} from "@/lib/design/status";
import { buildLabel, jobDetail, userLabel } from "@/lib/format";
import type { SerializedApiError } from "@/lib/api/server";
import type { JobFilters } from "@/lib/search-params";
import type { ListState } from "@/lib/search-params";
import { useDebouncedValue, useFilterNavigation } from "@/lib/use-filter-navigation";
import { PollIndicator } from "./poll-indicator";
import { toJobQuery } from "./query";

const COLUMNS =
  "88px minmax(130px,1.1fr) minmax(140px,1.2fr) 112px 62px minmax(110px,.9fr) minmax(88px,.8fr)";
const MIN_WIDTH = 790;

const SORT_OPTIONS = [
  { value: "-createdAt", label: "Newest first" },
  { value: "createdAt", label: "Oldest first" },
  { value: "serviceName", label: "Service A–Z" },
  { value: "-serviceName", label: "Service Z–A" },
];

export function JobsView({
  filters,
  listState,
  initialData,
  initialError,
}: {
  filters: JobFilters;
  listState: ListState;
  initialData?: Paginated<JobResponseDto>;
  initialError?: SerializedApiError;
}) {
  const router = useRouter();
  const navigate = useFilterNavigation("/jobs", filters, {
    state: listState === "loaded" ? undefined : listState,
  });
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const services = useQuery(microserviceLookupOptions());
  const users = useQuery(userLookupOptions());
  const templates = useQuery(templateLookupOptions());

  const query = useQuery({
    ...jobListOptions(toJobQuery(filters)),
    initialData,
    // A prefetch failure must not be cached as a successful empty page.
    enabled: true,
  });

  const page = query.data;
  const liveCount = countLiveJobs(page);

  const chips = (
    <div className="mb-4 flex flex-wrap items-center gap-[18px]">
      <ChipRow
        label="Type"
        current={filters.type}
        values={JOB_TYPES}
        tone={(v) => jobTypeToken(v as JobType)}
        onSelect={(type) => navigate({ type: type as JobType | "" })}
        mono
      />
      <ChipRow
        label="Status"
        current={filters.status}
        values={JOB_STATUSES}
        tone={(v) => statusToken(v as JobStatus)}
        onSelect={(status) => navigate({ status: status as JobStatus | "" })}
      />
      <PollIndicator
        liveCount={liveCount}
        intervalMs={POLL_INTERVAL_MS}
        className="ml-auto"
      />
    </div>
  );

  const controls = (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-[10px]">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by service name or version"
          aria-label="Search jobs"
          containerClassName="min-w-[220px] flex-1"
        />
        <Select
          ariaLabel="Filter by microservice"
          value={filters.service}
          onValueChange={(service) => navigate({ service })}
          options={[
            { value: "", label: "All services" },
            ...(services.data?.data ?? []).map((s) => ({
              value: s._id,
              label: s.name,
            })),
          ]}
        />
        <Select
          ariaLabel="Sort jobs"
          value={filters.sort}
          onValueChange={(sort) => navigate({ sort })}
          options={SORT_OPTIONS}
        />
      </div>
      {chips}
    </>
  );

  // The dev list-state switcher forces the shared states without breaking the
  // API; otherwise they follow the real query.
  const showLoading = listState === "loading" || (query.isPending && !page);
  const showError = listState === "error" || Boolean(query.error) || Boolean(initialError && !page);
  const showEmpty = listState === "empty" || page?.data.length === 0;

  return (
    <div className="animate-[var(--animate-rise)]">
      {controls}

      {showLoading ? (
        <ListSkeleton />
      ) : showError ? (
        <ErrorState
          status={initialError?.status ?? "502 Bad Gateway"}
          messages={
            initialError?.messages ?? [
              "Could not reach the provisioning API.",
              "connect ECONNREFUSED — check API_BASE_URL for this environment.",
            ]
          }
          path={initialError?.path ?? "GET /api/jobs"}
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
                "Type",
                "Service",
                "Detail",
                "Status",
                "Build",
                "Triggered by",
                "Created",
              ]}
            />
            {page.data.map((job) => {
              const live = isLiveStatus(job.status);
              const templateName =
                job.type === "initialize"
                  ? (templates.data?.data.find((t) => t._id === job.template)
                      ?.name ?? null)
                  : null;

              return (
                <DataGridRow
                  key={job._id}
                  columns={COLUMNS}
                  minWidth={MIN_WIDTH}
                  onClick={() => router.push(`/jobs/${job._id}` as Route)}
                  className={cn("text-[12.5px]", live && "bg-accent/4")}
                >
                  <div>
                    <JobTypeBadge type={job.type} />
                  </div>
                  <Truncate className="font-mono text-ink text-xs">
                    {job.serviceName}
                  </Truncate>
                  <Truncate className="text-ink-3">
                    {jobDetail(job, templateName)}
                  </Truncate>
                  <div>
                    <StatusBadge status={job.status} className="text-[11px]" />
                  </div>
                  <div className="font-mono text-ink-3 text-[11.5px]">
                    {buildLabel(job)}
                  </div>
                  <Truncate className="text-ink-2">
                    {userLabel(job.triggeredBy, users.data?.data ?? [])}
                  </Truncate>
                  <RelativeTime
                    iso={job.createdAt}
                    className="text-ink-4 block"
                  />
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

function ChipRow({
  label,
  current,
  values,
  tone,
  onSelect,
  mono = false,
}: {
  label: string;
  current: string;
  values: readonly string[];
  tone: (value: string) => { color: string; background: string };
  onSelect: (value: string) => void;
  mono?: boolean;
}) {
  const options = ["", ...values];
  return (
    <div className="flex flex-wrap items-center gap-[6px]">
      <span className="text-ink-6 mr-[3px] text-[10.5px] font-bold tracking-[.07em] uppercase">
        {label}
      </span>
      {options.map((value) => {
        const selected = current === value;
        const token = value ? tone(value) : null;
        return (
          <button
            key={value || "all"}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(value)}
            className={cn(
              "cursor-pointer rounded-[var(--radius-pill)] border px-[11px] py-[5px] text-xs font-semibold transition-colors",
              mono && "font-mono",
              !selected && "text-ink-4 border-white/10 bg-white/4 hover:bg-white/8",
            )}
            style={
              selected
                ? {
                    background: token?.background ?? "rgb(139 92 246 / 0.2)",
                    borderColor: token?.color ?? "rgb(139 92 246 / 0.5)",
                    color: token?.color ?? "var(--color-accent-soft-hover)",
                  }
                : undefined
            }
          >
            {value || "all"}
          </button>
        );
      })}
    </div>
  );
}
