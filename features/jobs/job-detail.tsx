"use client";

import { useQuery } from "@tanstack/react-query";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { RelativeTime } from "@/components/ui/relative-time";
import { useTriggerModal } from "@/features/triggers/trigger-modal-provider";
import {
  jobOptions,
  microserviceLookupOptions,
  templateLookupOptions,
  userLookupOptions,
} from "@/lib/api/queries";
import { jobsApi } from "@/lib/api/resources";
import type { SerializedApiError } from "@/lib/api/server";
import type { JobResponseDto, TemplateResponseDto } from "@/lib/api/types";
import { environmentColor } from "@/lib/design/environment";
import { JOB_TYPE_DTO } from "@/lib/design/job-type";
import { isLiveStatus, statusToken } from "@/lib/design/status";
import { absoluteTime, hasBuildNumber, userLabel } from "@/lib/format";
import type { UserResponseDto } from "@/lib/api/types";

interface RecordField {
  key: string;
  value: string;
  /** Second line explaining a null or an id. */
  sub?: string;
  mono?: boolean;
  color?: string;
  dim?: boolean;
}

export function JobDetail({
  id,
  initialData,
  initialError,
}: {
  id: string;
  initialData?: JobResponseDto;
  initialError?: SerializedApiError;
}) {
  const router = useRouter();
  const { open } = useTriggerModal();
  const users = useQuery(userLookupOptions());
  const templates = useQuery(templateLookupOptions());
  const services = useQuery(microserviceLookupOptions());

  const query = useQuery({ ...jobOptions(id), initialData });
  const job = query.data;

  if (initialError?.status === 404 || (query.error && !job)) {
    return (
      <EmptyState
        title="Job not found"
        body="The job record was deleted, or the id no longer resolves."
      />
    );
  }

  if (!job) {
    if (initialError) {
      return (
        <ErrorState
          status={initialError.status}
          messages={initialError.messages}
          path={initialError.path}
          onRetry={() => void query.refetch()}
        />
      );
    }
    return null;
  }

  const status = statusToken(job.status);
  const live = isLiveStatus(job.status);
  const hasBuild = hasBuildNumber(job);
  const serviceExists =
    Boolean(job.service) &&
    services.data?.data.some((s) => s._id === job.service);

  return (
    <div className="max-w-[900px] animate-[var(--animate-rise)]">
      <Card className="mb-4 px-6 py-[22px]">
        <div className="flex flex-wrap items-center gap-3">
          <JobTypeBadge type={job.type} className="px-[9px] py-1 text-xs" />
          <StatusBadge status={job.status} className="px-[11px] py-[5px] text-[12.5px]" />
          <span className="text-ink-5 text-[13px]">
            <RelativeTime iso={job.createdAt} withAbsolute />
          </span>
        </div>

        {live ? (
          <div
            aria-live="polite"
            className="border-accent/24 bg-accent/9 mt-4 flex items-center gap-[9px] rounded-[var(--radius-field-lg)] border px-[14px] py-[11px]"
          >
            <span
              aria-hidden
              className="border-accent-soft/30 border-t-accent-soft size-[13px] flex-none animate-[var(--animate-spin-fast)] rounded-full border-2"
            />
            <span className="text-accent-soft text-[12.5px] leading-[1.5]">
              Job is {job.status} — Jenkins reports back through the status
              callback, so this view refetches until the job settles.
            </span>
          </div>
        ) : null}

        <div className="mt-[18px] flex flex-wrap items-center gap-[9px]">
          {hasBuild && job.jobUrl ? (
            <a
              href={job.jobUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="text-ink-1 rounded-[var(--radius-control)] border border-line-4 bg-white/5 px-[14px] py-[9px] text-[13px] font-semibold transition-colors hover:bg-white/10"
            >
              Open in Jenkins ↗
            </a>
          ) : (
            <span className="text-ink-5 rounded-[var(--radius-control)] border border-dashed border-line-4 bg-white/3 px-[14px] py-[9px] text-[12.5px]">
              No build number yet — Jenkins link withheld
            </span>
          )}

          {serviceExists ? (
            <Button
              variant="ghost"
              onClick={() =>
                router.push(`/microservices/${job.service}` as Route)
              }
            >
              View microservice
            </Button>
          ) : null}

          <Button
            variant="danger"
            className="ml-auto"
            onClick={() =>
              open({
                kind: "confirm",
                title: "Delete job record",
                description:
                  "Removes the audit record only. Nothing is torn down in Jenkins.",
                body: `This deletes the ${job.type} record for ${job.serviceName}. The Jenkins build history is untouched.`,
                endpoint: `DELETE /api/jobs/${job._id}`,
                doneMessage: "Job record deleted",
                action: () => jobsApi.remove(job._id),
                onDone: () => router.push("/jobs"),
              })
            }
          >
            Delete job record
          </Button>
        </div>
      </Card>

      <Card className="overflow-x-auto">
        <div className="flex items-center justify-between gap-3 px-[22px] pt-[15px] pb-[13px]">
          <h2 className="font-display m-0 text-[17px] font-semibold">
            Job record
          </h2>
          <span className="font-mono text-ink-5 text-[11.5px]">
            {JOB_TYPE_DTO[job.type]}
          </span>
        </div>

        {buildFields(job, users.data?.data ?? [], templates.data?.data ?? [], status.color).map(
          (field) => (
            <div
              key={field.key}
              className="flex gap-4 border-t border-t-white/6 px-[22px] py-3"
            >
              <div className="text-ink-6 w-[118px] flex-none pt-[2px] text-[11px] font-bold tracking-[.05em] uppercase">
                {field.key}
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`text-[13px] break-all ${field.mono ? "font-mono" : ""} ${
                    field.dim ? "text-ink-6" : "text-ink"
                  }`}
                  style={field.color ? { color: field.color } : undefined}
                >
                  {field.value}
                </div>
                {field.sub ? (
                  <div className="text-ink-6 mt-[2px] text-[11.5px]">
                    {field.sub}
                  </div>
                ) : null}
              </div>
            </div>
          ),
        )}
      </Card>
    </div>
  );
}

/**
 * The per-type field list. Base fields first, then whatever the job's own DTO
 * adds — which is why `JobResponseDto` is a discriminated union.
 */
function buildFields(
  job: JobResponseDto,
  users: UserResponseDto[],
  templates: TemplateResponseDto[],
  statusColor: string,
): RecordField[] {
  const live = isLiveStatus(job.status);
  const hasBuild = hasBuildNumber(job);

  const fields: RecordField[] = [
    { key: "_id", value: job._id, mono: true, dim: true },
    { key: "type", value: job.type, mono: true },
    {
      key: "status",
      value: job.status,
      sub: live ? "set by the Jenkins status callback" : undefined,
      mono: true,
      color: statusColor,
    },
    { key: "serviceName", value: job.serviceName, mono: true },
    {
      key: "service",
      value: job.service ?? "null",
      sub: job.service
        ? undefined
        : "destroy jobs keep no microservice reference",
      mono: true,
      dim: !job.service,
    },
    {
      key: "buildNumber",
      value: hasBuild ? String(job.buildNumber) : "undefined",
      sub: hasBuild ? undefined : "Jenkins has not assigned one yet",
      mono: true,
      dim: !hasBuild,
    },
    {
      key: "createdAt",
      value: absoluteTime(job.createdAt),
      mono: true,
    },
  ];

  if (job.triggeredBy) {
    fields.push({
      key: "triggeredBy",
      value: userLabel(job.triggeredBy, users),
      sub: job.triggeredBy,
    });
  }

  if (job.type === "initialize") {
    const template = templates.find((t) => t._id === job.template);
    fields.push({
      key: "template",
      value: template?.name ?? job.template,
      sub: template?.repositoryUrl,
      mono: true,
    });
  }

  if (job.type === "deploy") {
    fields.push({
      key: "targetEnv",
      value: job.targetEnv,
      sub: "dev · staging · prod",
      mono: true,
      color: environmentColor(job.targetEnv),
    });
    fields.push({ key: "version", value: job.version, mono: true });
    fields.push({ key: "digest", value: job.digest, mono: true, dim: true });
  }

  if (job.type === "build") {
    fields.push({ key: "version", value: job.version, mono: true });
    fields.push({ key: "branch", value: job.branch, mono: true });
  }

  return fields;
}
