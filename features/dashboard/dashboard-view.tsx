"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
  Truncate,
} from "@/components/ui/data-grid";
import { RelativeTime } from "@/components/ui/relative-time";
import { ErrorState, ListSkeleton } from "@/components/ui/states";
import { useJobCount, useJobs } from "@/lib/hooks/use-jobs";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import {
  TEMPLATE_LOOKUP_QUERY,
  useTemplates,
} from "@/lib/hooks/use-templates";
import type { JobStatus, JobType } from "@/lib/api/types";
import { JOB_TYPES, jobTypeToken } from "@/lib/design/job-type";
import { statusToken } from "@/lib/design/status";
import { buildLabel, relativeTime } from "@/lib/format";

/**
 * How many jobs the *Recent jobs* table reads. Only that table — the tiles and
 * the by-type bars are whole-collection totals from `meta.total`, so they no
 * longer move when this number changes.
 */
export const DASHBOARD_JOB_LIMIT = 20;

const COLUMNS = "88px minmax(150px,1.6fr) 112px 62px minmax(92px,1fr)";

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
const RECENT_JOB_COLUMN_LABELS = ["Type", "Service", "Status", "Build", "Created"] as const;

const TILES: {
  label: string;
  status: JobStatus;
  hint: string;
}[] = [
  { label: "Running", status: "running", hint: "pipeline in flight" },
  { label: "Pending", status: "pending", hint: "awaiting Jenkins" },
  { label: "Success", status: "success", hint: "settled clean" },
  { label: "Failure", status: "failure", hint: "needs a look" },
];

export function DashboardView() {
  const router = useRouter();
  const templates = useTemplates(TEMPLATE_LOOKUP_QUERY);
  const services = useMicroservices(MICROSERVICE_LOOKUP_QUERY);

  const query = useJobs({ limit: DASHBOARD_JOB_LIMIT, sort: "-createdAt" });
  const recent = query.items;

  /*
   * Spelled out one call per key rather than mapped over TILES/JOB_TYPES: the
   * hook count has to be fixed, and a `.map()` over a constant only looks like
   * it is. Each is a `limit: 1` request answered by `meta.total`.
   */
  const statusTotals: Record<JobStatus, number | undefined> = {
    running: useJobCount({ status: "running" }),
    pending: useJobCount({ status: "pending" }),
    success: useJobCount({ status: "success" }),
    failure: useJobCount({ status: "failure" }),
  };
  const typeTotals: Record<JobType, number | undefined> = {
    initialize: useJobCount({ type: "initialize" }),
    build: useJobCount({ type: "build" }),
    deploy: useJobCount({ type: "deploy" }),
    destroy: useJobCount({ type: "destroy" }),
  };

  if (query.isLoading) {
    return <ListSkeleton />;
  }

  if (query.isError) {
    return (
      <ErrorState
        status={query.error?.statusCode ?? "502 Bad Gateway"}
        messages={
          query.error?.messages ?? ["Could not reach the provisioning API."]
        }
        path={query.error?.path ?? "GET /api/jobs"}
        onRetry={query.refetch}
      />
    );
  }

  const typeCounts = JOB_TYPES.map((type) => ({
    type,
    count: typeTotals[type],
  }));
  // `?? 0` only for the scale — an unresolved count must not stretch the bars.
  const maxTypeCount = Math.max(1, ...typeCounts.map((t) => t.count ?? 0));

  const failures = recent.filter((job) => job.status === "failure").slice(0, 4);

  const templateUse = templates.items.map((template) => ({
    name: template.name,
    count: services.items.filter(
      (service) => service.template === template.name,
    ).length,
  }));

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="grid gap-[13px] [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
        {TILES.map((tile) => {
          const token = statusToken(tile.status);
          return (
            <Card key={tile.status} className="rounded-[var(--radius-card)] px-[18px] py-4">
              <div className="text-ink-4 flex items-center gap-2 text-xs font-medium">
                <span
                  aria-hidden
                  className={`size-2 rounded-full ${token.live ? "animate-[var(--animate-pulse-soft)]" : ""}`}
                  style={{ background: token.color }}
                />
                {tile.label}
              </div>
              <div className="font-display mt-[7px] text-[30px] leading-none font-bold">
                {statusTotals[tile.status] ?? "—"}
              </div>
              <div className="text-ink-6 mt-[5px] text-[11.5px]">
                {tile.hint}
              </div>
            </Card>
          );
        })}
      </div>

      <p className="text-ink-6 mt-[11px] text-[11.5px]">
        Whole-collection totals from{" "}
        <span className="font-mono">GET /api/jobs?status=…&amp;limit=1</span> —
        every job, not just the page below.
      </p>

      <div className="mt-[22px] grid grid-cols-1 items-start gap-4 sm:[grid-template-columns:repeat(auto-fit,minmax(600px,1fr))]">
        <DataGrid>
          <div className="flex items-center justify-between gap-[14px] px-5 pt-4 pb-[14px]">
            <div>
              <h2 className="font-display m-0 text-lg font-semibold">
                Recent jobs
              </h2>
              <div className="text-ink-5 mt-[2px] text-xs">
                All four types, newest first
              </div>
            </div>
            <Link
              href="/jobs"
              className="text-ink-1 rounded-[var(--radius-control)] border border-line-4 bg-white/5 px-3 py-[7px] text-[12.5px] font-semibold transition-colors hover:bg-white/10"
            >
              View all
            </Link>
          </div>

          <DataGridHeader
            columns={COLUMNS}
            className="border-t border-t-white/7 py-[9px]"
            labels={[...RECENT_JOB_COLUMN_LABELS]}
          />

          {recent.slice(0, 10).map((job) => {
            return (
              <DataGridRow
                key={job._id}
                columns={COLUMNS}
                className="py-3"
                onClick={() => router.push(`/jobs/${job._id}` as Route)}
                cells={[
                  {
                    label: RECENT_JOB_COLUMN_LABELS[0],
                    leading: true,
                    content: <JobTypeBadge type={job.type} className="text-[11px]" />,
                  },
                  {
                    label: RECENT_JOB_COLUMN_LABELS[1],
                    primary: true,
                    content: (
                      <Truncate className="font-mono text-ink text-[12.5px]">
                        {job.serviceName}
                      </Truncate>
                    ),
                  },
                  {
                    label: RECENT_JOB_COLUMN_LABELS[2],
                    content: <StatusBadge status={job.status} />,
                  },
                  {
                    label: RECENT_JOB_COLUMN_LABELS[3],
                    content: (
                      <div className="font-mono text-ink-3 text-xs">
                        {buildLabel(job)}
                      </div>
                    ),
                  },
                  {
                    label: RECENT_JOB_COLUMN_LABELS[4],
                    content: (
                      <RelativeTime
                        iso={job.createdAt}
                        className="text-ink-3 block text-[12.5px]"
                      />
                    ),
                  },
                ]}
              />
            );
          })}
        </DataGrid>

        <div className="flex flex-col gap-4">
          <Card className="px-5 py-[18px]">
            <h2 className="font-display m-0 mb-[14px] text-[17px] font-semibold">
              Jobs by type
            </h2>
            <div className="flex flex-col gap-3">
              {typeCounts.map(({ type, count }) => {
                const token = jobTypeToken(type);
                return (
                  <div key={type}>
                    <div className="mb-[6px] flex items-center justify-between text-[12.5px]">
                      <span className="font-mono" style={{ color: token.color }}>
                        {type}
                      </span>
                      <span className="text-ink-4">{count ?? "—"}</span>
                    </div>
                    <div className="h-[6px] overflow-hidden rounded-[var(--radius-pill)] bg-white/6">
                      <div
                        className="h-full rounded-[var(--radius-pill)]"
                        style={{
                          width: `${Math.round(((count ?? 0) / maxTypeCount) * 100)}%`,
                          background: token.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="px-5 py-[18px]">
            <h2 className="font-display m-0 mb-1 text-[17px] font-semibold">
              Needs attention
            </h2>
            <div className="text-ink-5 mb-[13px] text-xs">
              Jobs that ended in failure
            </div>
            <div className="flex flex-col gap-[9px]">
              {failures.map((job) => {
                return (
                  <button
                    key={job._id}
                    type="button"
                    onClick={() => router.push(`/jobs/${job._id}` as Route)}
                    className="border-danger/22 flex w-full cursor-pointer items-center gap-[10px] rounded-[var(--radius-field-lg)] border bg-[rgb(255_95_109_/_0.08)] px-3 py-[10px] text-left transition-colors hover:bg-[rgb(255_95_109_/_0.14)]"
                  >
                    <span
                      aria-hidden
                      className="bg-danger size-2 flex-none rounded-full"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="font-mono text-ink block overflow-hidden text-[12.5px] text-ellipsis whitespace-nowrap">
                        {job.serviceName}
                      </span>
                      <span className="text-ink-4 mt-[2px] block text-[11.5px]">
                        {job.type} · {relativeTime(job.createdAt)}
                      </span>
                    </span>
                    <span aria-hidden className="text-ink-5 text-[13px]">
                      ›
                    </span>
                  </button>
                );
              })}
              {failures.length === 0 ? (
                <div className="text-ink-5 text-[12.5px]">
                  Nothing failed in the last page of jobs.
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="px-5 py-[18px]">
            <h2 className="font-display m-0 mb-[13px] text-[17px] font-semibold">
              Templates in use
            </h2>
            <div className="flex flex-col gap-[10px]">
              {templateUse.map((template) => (
                <div
                  key={template.name}
                  className="flex items-center gap-[10px] text-[12.5px]"
                >
                  <span className="font-mono text-ink-2 min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                    {template.name}
                  </span>
                  <span className="text-ink-4 flex-none">
                    {template.count} services
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
