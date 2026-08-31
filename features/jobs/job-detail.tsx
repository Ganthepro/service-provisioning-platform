"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { RelativeTime } from "@/components/ui/relative-time";
import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { openModal } from "@/lib/store/ui.store";
import { useJob } from "@/lib/hooks/use-jobs";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import { TEMPLATE_LOOKUP_QUERY, useTemplates } from "@/lib/hooks/use-templates";
import { USER_LOOKUP_QUERY, useUsers } from "@/lib/hooks/use-users";
import { jobsApi } from "@/lib/api/resources";
import { invalidateJobs } from "@/lib/store/job.store";
import type { JobView, Template } from "@/lib/api/types";
import { environmentColor } from "@/lib/design/environment";
import { JOB_TYPE_DTO } from "@/lib/design/job-type";
import { isLiveStatus, statusToken } from "@/lib/design/status";
import { absoluteTime, hasBuildNumber, userLabel } from "@/lib/format";
import type { User } from "@/lib/api/types";

interface RecordField {
  key: string;
  value: string;
  /** Second line explaining a null or an id. */
  sub?: string;
  mono?: boolean;
  color?: string;
  dim?: boolean;
}

export function JobDetail({ id }: { id: string }) {
  const router = useRouter();
  const open = openModal;
  const users = useUsers(USER_LOOKUP_QUERY);
  const templates = useTemplates(TEMPLATE_LOOKUP_QUERY);
  const services = useMicroservices(MICROSERVICE_LOOKUP_QUERY);

  const query = useJob(id);
  const job = query.data;

  // The header renders above every branch, so the acting-as dropdown is not
  // torn down and re-mounted when the data underneath it changes.
  const header = (
    <PageHeader
      title={job?.serviceName ?? "Job"}
      subtitle={job ? `${job.type} job` : undefined}
      breadcrumb={{ href: "/jobs", label: "Jobs" }}
    />
  );

  if (query.error?.statusCode === 404) {
    return (
      <>
        {header}
        <PageBody>
          <EmptyState
            title="Job not found"
            body="The job record was deleted, or the id no longer resolves."
          />
        </PageBody>
      </>
    );
  }

  if (!job) {
    return (
      <>
        {header}
        <PageBody>
          {query.isError && query.error ? (
            <ErrorState
              status={query.error.statusCode}
              messages={query.error.messages}
              path={query.error.path}
              onRetry={query.refetch}
            />
          ) : (
            <ListSkeleton rows={5} />
          )}
        </PageBody>
      </>
    );
  }

  const status = statusToken(job.status);
  const live = isLiveStatus(job.status);
  const hasBuild = hasBuildNumber(job);
  // Only a job triggered in this session carries `service`; a job read back
  // from the API has no microservice reference to link to.
  const serviceExists =
    Boolean(job.service) && services.items.some((s) => s._id === job.service);

  return (
    <>
      {header}
      <PageBody>
        <div className="max-w-[900px] animate-[var(--animate-rise)]">
          <Card className="mb-4 px-6 py-[22px]">
            <div className="flex flex-wrap items-center gap-3">
              <JobTypeBadge type={job.type} className="px-[9px] py-1 text-xs" />
              <StatusBadge
                status={job.status}
                className="px-[11px] py-[5px] text-[12.5px]"
              />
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
                    onDone: () => {
                      invalidateJobs();
                      router.push("/jobs");
                    },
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

            {buildFields(job, users.items, templates.items, status.color).map(
              (field) => (
                <div
                  key={field.key}
                  className="flex flex-col gap-1 border-t border-t-white/6 px-[22px] py-3 sm:flex-row sm:gap-4"
                >
                  <div className="text-ink-6 w-full pt-[2px] text-[11px] font-bold tracking-[.05em] uppercase sm:w-[118px] sm:flex-none">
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
      </PageBody>
    </>
  );
}

/**
 * The record's field list: the six `JobResponseDto` fields, plus the per-type
 * ones **only when they have a value**.
 *
 * `GET /api/jobs/:id` returns none of the per-type fields, so they are present
 * only for a job triggered in this session, whose POST response carried them
 * (`DeployJobResponseDto` and friends). A field the response does not carry
 * gets no row at all rather than a placeholder one.
 */
function buildFields(
  job: JobView,
  users: readonly User[],
  templates: readonly Template[],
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
      key: "buildNumber",
      value: hasBuild ? String(job.buildNumber) : "undefined",
      sub: hasBuild ? undefined : "Jenkins has not assigned one yet",
      mono: true,
      dim: !hasBuild,
    },
    { key: "createdAt", value: absoluteTime(job.createdAt), mono: true },
    {
      key: "jobUrl",
      value: job.jobUrl,
      sub: hasBuild ? undefined : "resolves once Jenkins queues the build",
      mono: true,
      dim: !hasBuild,
    },
  ];

  if (job.service) {
    fields.push({ key: "service", value: job.service, mono: true, dim: true });
  }

  if (job.triggeredBy) {
    fields.push({
      key: "triggeredBy",
      value: userLabel(job.triggeredBy, users),
      sub: job.triggeredBy,
    });
  }

  if (job.template) {
    const template = templates.find((t) => t._id === job.template);
    fields.push({
      key: "template",
      value: template?.name ?? job.template,
      sub: template?.repositoryUrl,
      mono: true,
    });
  }

  if (job.targetEnv) {
    fields.push({
      key: "targetEnv",
      value: job.targetEnv,
      sub: "dev · staging · prod",
      mono: true,
      color: environmentColor(job.targetEnv),
    });
  }

  if (job.version) {
    fields.push({ key: "version", value: job.version, mono: true });
  }

  if (job.branch) {
    fields.push({ key: "branch", value: job.branch, mono: true });
  }

  if (job.digest) {
    fields.push({ key: "digest", value: job.digest, mono: true, dim: true });
  }

  return fields;
}
