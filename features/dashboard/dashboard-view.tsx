"use client";

import { useQuery } from "@tanstack/react-query";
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
import {
  jobListOptions,
  microserviceLookupOptions,
  templateLookupOptions,
} from "@/lib/api/queries";
import type { SerializedApiError } from "@/lib/api/server";
import type { JobResponseDto, JobStatus, Paginated } from "@/lib/api/types";
import { JOB_TYPES, jobTypeToken } from "@/lib/design/job-type";
import { statusToken } from "@/lib/design/status";
import { buildLabel, jobDetail, relativeTime } from "@/lib/format";
import type { ListState } from "@/lib/search-params";

/**
 * The API exposes no aggregate endpoint, so the tiles are counted client-side
 * from one page of jobs — which the design states on-screen rather than
 * implying these are server-side totals.
 */
export const DASHBOARD_JOB_LIMIT = 20;

const COLUMNS = "88px minmax(150px,1.6fr) 112px 62px minmax(92px,1fr)";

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

export function DashboardView({
  listState,
  initialData,
  initialError,
}: {
  listState: ListState;
  initialData?: Paginated<JobResponseDto>;
  initialError?: SerializedApiError;
}) {
  const router = useRouter();
  const templates = useQuery(templateLookupOptions());
  const services = useQuery(microserviceLookupOptions());

  const query = useQuery({
    ...jobListOptions({ limit: DASHBOARD_JOB_LIMIT, sort: "-createdAt" }),
    initialData,
  });
  const recent = query.data?.data ?? [];

  if (listState === "loading" || (query.isPending && !query.data)) {
    return <ListSkeleton />;
  }

  if (listState === "error" || (query.error && !query.data)) {
    return (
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
    );
  }

  const countByStatus = (status: JobStatus) =>
    recent.filter((job) => job.status === status).length;

  const typeCounts = JOB_TYPES.map((type) => ({
    type,
    count: recent.filter((job) => job.type === type).length,
  }));
  const maxTypeCount = Math.max(1, ...typeCounts.map((t) => t.count));

  const failures = recent.filter((job) => job.status === "failure").slice(0, 4);

  const templateUse = (templates.data?.data ?? []).map((template) => ({
    name: template.name,
    count: (services.data?.data ?? []).filter(
      (service) => service.templateId === template._id,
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
                {countByStatus(tile.status)}
              </div>
              <div className="text-ink-6 mt-[5px] text-[11.5px]">
                {tile.hint}
              </div>
            </Card>
          );
        })}
      </div>

      <p className="text-ink-6 mt-[11px] text-[11.5px]">
        Counted client-side from{" "}
        <span className="font-mono">
          GET /api/jobs?limit={DASHBOARD_JOB_LIMIT}
        </span>{" "}
        — the API exposes no aggregate endpoint.
      </p>

      <div className="mt-[22px] grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(600px,1fr))]">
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
            labels={["Type", "Service", "Status", "Build", "Created"]}
          />

          {recent.slice(0, 10).map((job) => {
            const templateName =
              job.type === "initialize"
                ? (templates.data?.data.find((t) => t._id === job.template)
                    ?.name ?? null)
                : null;
            return (
              <DataGridRow
                key={job._id}
                columns={COLUMNS}
                className="py-3"
                onClick={() => router.push(`/jobs/${job._id}` as Route)}
              >
                <div>
                  <JobTypeBadge type={job.type} className="text-[11px]" />
                </div>
                <Truncate
                  className="font-mono text-ink text-[12.5px]"
                  title={jobDetail(job, templateName)}
                >
                  {job.serviceName}
                </Truncate>
                <div>
                  <StatusBadge status={job.status} />
                </div>
                <div className="font-mono text-ink-3 text-xs">
                  {buildLabel(job)}
                </div>
                <RelativeTime
                  iso={job.createdAt}
                  className="text-ink-3 block text-[12.5px]"
                />
              </DataGridRow>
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
                      <span className="text-ink-4">{count}</span>
                    </div>
                    <div className="h-[6px] overflow-hidden rounded-[var(--radius-pill)] bg-white/6">
                      <div
                        className="h-full rounded-[var(--radius-pill)]"
                        style={{
                          width: `${Math.round((count / maxTypeCount) * 100)}%`,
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
                const templateName =
                  job.type === "initialize"
                    ? (templates.data?.data.find((t) => t._id === job.template)
                        ?.name ?? null)
                    : null;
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
                        {job.type} · {jobDetail(job, templateName)} ·{" "}
                        {relativeTime(job.createdAt)}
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
