"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DataGrid, DataGridHeader, DataGridRow } from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { RelativeTime } from "@/components/ui/relative-time";
import { useJobs } from "@/lib/hooks/use-jobs";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import { jobsApi } from "@/lib/api/resources";
import { invalidateJobs } from "@/lib/store/job.store";
import { openModal } from "@/lib/store/ui.store";
import type { JobStatus, JobType } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { JOB_TYPES, jobTypeToken } from "@/lib/design/job-type";
import {
  isLiveStatus,
  JOB_STATUSES,
  POLL_INTERVAL_MS,
  statusToken,
} from "@/lib/design/status";
import { buildLabel, hasBuildNumber } from "@/lib/format";
import type { JobFilters } from "@/lib/search-params";
import { useDebouncedValue, useFilterNavigation } from "@/lib/use-filter-navigation";
import { PollIndicator } from "./poll-indicator";
import { searchJobs, toJobQuery } from "./query";

// Selection, then one column per `JobResponseDto` field: type, serviceName
// (with `_id` beneath), status, buildNumber, createdAt, jobUrl. There is no
// Detail or Triggered-by column — the DTO carries neither, so both could only
// ever render a placeholder. See docs/api-notes.md.
const COLUMNS =
  "28px 88px minmax(180px,1.6fr) 112px 62px minmax(96px,.8fr) 58px";
const MIN_WIDTH = 696;

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
const JOB_COLUMN_LABELS = ["", "Type", "Service", "Status", "Build", "Created", ""] as const;

/** Frozen so "nothing selected" is one identity, not a new Set per render. */
const NO_SELECTION: ReadonlySet<string> = new Set();

const SORT_OPTIONS = [
  { value: "-createdAt", label: "Newest first" },
  { value: "createdAt", label: "Oldest first" },
  { value: "serviceName", label: "Service A–Z" },
  { value: "-serviceName", label: "Service Z–A" },
];

export function JobsView({
  filters,
}: {
  filters: JobFilters;
}) {
  const router = useRouter();
  const navigate = useFilterNavigation("/jobs", filters);
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const services = useMicroservices(MICROSERVICE_LOOKUP_QUERY);
  const query = useJobs(toJobQuery(filters));
  const page = query.data;
  // Server-side free-text search returns 0 rows for every value, so the page
  // is sized to hold the whole collection and filtered here instead.
  const rows = searchJobs(query.items, search);
  const liveCount = query.pollingCount;

  const [selectedIds, setSelectedIds] =
    useState<ReadonlySet<string>>(NO_SELECTION);
  // Intersected with what is on screen rather than reset when the filters or
  // the page change: a reset would need an effect, and this repo's ESLint has
  // `set-state-in-effect` as an error. It also means a deleted row leaves the
  // selection on its own, as soon as the refetched list no longer contains it.
  const selected = rows.filter((job) => selectedIds.has(job._id));
  const allSelected = rows.length > 0 && selected.length === rows.length;

  const toggle = (id: string) =>
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelectedIds(
      allSelected ? NO_SELECTION : new Set(rows.map((job) => job._id)),
    );

  const clearSelection = () => setSelectedIds(NO_SELECTION);

  const confirmDelete = () => {
    const targets = selected;
    const count = targets.length;
    openModal({
      kind: "confirm",
      title: count === 1 ? "Delete job record" : `Delete ${count} job records`,
      description:
        "Removes the audit records only. Nothing is torn down in Jenkins.",
      body:
        count === 1
          ? `This deletes the ${targets[0].type} record for ${targets[0].serviceName}. The Jenkins build history is untouched.`
          : `This deletes ${count} job records across ${new Set(targets.map((job) => job.serviceName)).size} service(s). The Jenkins build history is untouched.`,
      endpoint: `DELETE /api/jobs/:id × ${count}`,
      confirmLabel: count === 1 ? "Delete" : `Delete ${count}`,
      doneMessage:
        count === 1 ? "Job record deleted" : `${count} job records deleted`,
      action: async () => {
        const results = await Promise.allSettled(
          targets.map((job) => jobsApi.remove(job._id)),
        );
        // Refetch either way: a partial failure still deleted the rest, and
        // the list has to stop showing them.
        invalidateJobs();
        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed > 0) {
          throw new Error(
            `${failed} of ${count} records could not be deleted. The others were removed.`,
          );
        }
      },
      onDone: clearSelection,
    });
  };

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
          placeholder="Filter by service, type or status"
          aria-label="Search jobs"
          containerClassName="min-w-[220px] flex-1"
        />
        <Select
          ariaLabel="Filter by microservice"
          value={filters.service}
          onValueChange={(service) => navigate({ service })}
          options={[
            { value: "", label: "All services" },
            // Value is the *name*: `?service=<id>` returns 0 rows, the API
            // filters jobs by `serviceName`.
            ...services.items.map((s) => ({
              value: s.name,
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

  return (
    <div className="animate-[var(--animate-rise)]">
      {controls}

      {query.isLoading ? (
        <ListSkeleton />
      ) : query.isError ? (
        <ErrorState
          status={query.error?.statusCode ?? "502 Bad Gateway"}
          messages={
            query.error?.messages ?? ["Could not reach the provisioning API."]
          }
          path={query.error?.path ?? "GET /api/jobs"}
          onRetry={query.refetch}
        />
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : page ? (
        <>
          {selected.length > 0 ? (
            <div
              aria-live="polite"
              className="border-accent/24 bg-accent/9 mb-3 flex flex-wrap items-center gap-3 rounded-[var(--radius-field-lg)] border px-[14px] py-[10px]"
            >
              <span className="text-accent-soft text-[12.5px] font-semibold">
                {selected.length} selected
              </span>
              <Button variant="danger" size="sm" onClick={confirmDelete}>
                Delete records
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSelection}>
                Clear
              </Button>
            </div>
          ) : null}

          <DataGrid>
            <DataGridHeader
              columns={COLUMNS}
              minWidth={MIN_WIDTH}
              labels={[
                <Checkbox
                  key="select-all"
                  checked={allSelected}
                  indeterminate={selected.length > 0 && !allSelected}
                  onCheckedChange={toggleAll}
                  label={
                    allSelected
                      ? "Clear selection"
                      : `Select all ${rows.length} jobs`
                  }
                />,
                ...JOB_COLUMN_LABELS.slice(1),
              ]}
            />
            {rows.map((job) => {
              const live = isLiveStatus(job.status);
              const isSelected = selectedIds.has(job._id);

              return (
                <DataGridRow
                  key={job._id}
                  columns={COLUMNS}
                  minWidth={MIN_WIDTH}
                  onClick={() => router.push(`/jobs/${job._id}` as Route)}
                  containsControls
                  className={cn(
                    "text-[12.5px]",
                    live && "bg-accent/4",
                    isSelected && "bg-accent/12",
                  )}
                  cells={[
                    {
                      label: JOB_COLUMN_LABELS[0],
                      leading: true,
                      content: (
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggle(job._id)}
                          label={`Select the ${job.type} job for ${job.serviceName}`}
                        />
                      ),
                    },
                    {
                      label: JOB_COLUMN_LABELS[1],
                      leading: true,
                      content: <JobTypeBadge type={job.type} />,
                    },
                    {
                      label: JOB_COLUMN_LABELS[2],
                      primary: true,
                      content: (
                        <div className="min-w-0">
                          {/* The row is a div now that it holds a checkbox,
                              so this link is what keyboard users tab to. */}
                          <Link
                            href={`/jobs/${job._id}` as Route}
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono text-ink block overflow-hidden text-xs text-ellipsis whitespace-nowrap hover:underline"
                          >
                            {job.serviceName}
                          </Link>
                          <div className="font-mono text-ink-7 mt-[2px] text-[10.5px]">
                            {job._id}
                          </div>
                        </div>
                      ),
                    },
                    {
                      label: JOB_COLUMN_LABELS[3],
                      content: (
                        <StatusBadge status={job.status} className="text-[11px]" />
                      ),
                    },
                    {
                      label: JOB_COLUMN_LABELS[4],
                      content: (
                        <div className="font-mono text-ink-3 text-[11.5px]">
                          {buildLabel(job)}
                        </div>
                      ),
                    },
                    {
                      label: JOB_COLUMN_LABELS[5],
                      content: (
                        <RelativeTime
                          iso={job.createdAt}
                          className="text-ink-4 block"
                        />
                      ),
                    },
                    {
                      label: JOB_COLUMN_LABELS[6],
                      // jobUrl only resolves once Jenkins has queued the build.
                      content:
                        hasBuildNumber(job) && job.jobUrl ? (
                          <a
                            href={job.jobUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            onClick={(e) => e.stopPropagation()}
                            className="text-accent-soft hover:text-accent-soft-hover text-[11.5px] font-semibold"
                          >
                            Build ↗
                          </a>
                        ) : null,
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
