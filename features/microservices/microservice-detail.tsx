"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Chip, JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DataGridHeader,
  DataGridRow,
  Truncate,
} from "@/components/ui/data-grid";
import { Label, TextInput } from "@/components/ui/input";
import { RelativeTime } from "@/components/ui/relative-time";
import {
  EmptyState,
  ErrorState,
  ValidationSummary,
} from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { PollIndicator } from "@/features/jobs/poll-indicator";
import { useTriggerModal } from "@/features/triggers/trigger-modal-provider";
import { toMessages } from "@/features/triggers/use-job-trigger";
import {
  countLiveJobs,
  jobListOptions,
  microserviceOptions,
  queryKeys,
  templateLookupOptions,
  userLookupOptions,
} from "@/lib/api/queries";
import { microservicesApi } from "@/lib/api/resources";
import type { SerializedApiError } from "@/lib/api/server";
import type {
  DeployJobDto,
  JobResponseDto,
  MicroserviceResponseDto,
  Paginated,
} from "@/lib/api/types";
import { absoluteTime, buildLabel, hasBuildNumber, jobDetail, userLabel } from "@/lib/format";

const HISTORY_COLUMNS =
  "86px minmax(130px,1fr) 110px 62px minmax(92px,.85fr) 58px";
const HISTORY_MIN_WIDTH = 538;

export function MicroserviceDetail({
  id,
  initialService,
  initialJobs,
  initialError,
}: {
  id: string;
  initialService?: MicroserviceResponseDto;
  initialJobs?: Paginated<JobResponseDto>;
  initialError?: SerializedApiError;
}) {
  const router = useRouter();
  const { open } = useTriggerModal();
  const users = useQuery(userLookupOptions());
  const templates = useQuery(templateLookupOptions());

  const serviceQuery = useQuery({
    ...microserviceOptions(id),
    initialData: initialService,
  });
  const service = serviceQuery.data;

  const jobsQuery = useQuery({
    ...jobListOptions({ service: id, limit: 50, sort: "-createdAt" }),
    initialData: initialJobs,
  });
  const jobs = jobsQuery.data?.data ?? [];
  const liveCount = countLiveJobs(jobsQuery.data);

  if (initialError?.status === 404 || (serviceQuery.error && !service)) {
    return (
      <EmptyState
        title="Microservice not found"
        body="The record was deleted, or the id no longer resolves."
      />
    );
  }

  if (!service) {
    if (initialError) {
      return (
        <ErrorState
          status={initialError.status}
          messages={initialError.messages}
          path={initialError.path}
          onRetry={() => void serviceQuery.refetch()}
        />
      );
    }
    return null;
  }

  const lastDeploy = service.lastDeploy
    ? jobs.find(
        (job): job is DeployJobDto =>
          job._id === service.lastDeploy && job.type === "deploy",
      )
    : undefined;

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-[18px]">
        <div className="flex min-w-0 flex-wrap items-center gap-[11px]">
          <Chip>{service.template}</Chip>
          <span className="text-ink-5 text-[12.5px]">
            created by{" "}
            <span className="text-ink-2">
              {userLabel(service.createdBy, users.data?.data ?? [])}
            </span>
          </span>
          <span className="font-mono text-ink-7 text-[11.5px]">
            {service._id}
          </span>
        </div>
        <div className="flex flex-none gap-2">
          <Button
            variant="ghost"
            onClick={() => open({ kind: "build", serviceId: service._id })}
          >
            Build
          </Button>
          <Button
            variant="primary"
            onClick={() => open({ kind: "deploy", serviceId: service._id })}
          >
            Deploy
          </Button>
          <Button
            variant="danger"
            onClick={() => open({ kind: "destroy", serviceId: service._id })}
          >
            Destroy
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(430px,1fr))]">
        <RecordCard
          service={service}
          lastDeploy={lastDeploy}
          createdByLabel={userLabel(service.createdBy, users.data?.data ?? [])}
        />

        <Card className="overflow-x-auto">
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-[13px]">
            <div className="min-w-0">
              <h2 className="font-display m-0 text-[17px] font-semibold">
                Job history
              </h2>
              <div className="font-mono text-ink-5 mt-[3px] text-[11.5px]">
                GET /api/jobs?service={service._id}
              </div>
            </div>
            <PollIndicator liveCount={liveCount} noun="job" />
          </div>

          <DataGridHeader
            columns={HISTORY_COLUMNS}
            minWidth={HISTORY_MIN_WIDTH}
            className="border-t border-t-white/7"
            labels={["Type", "Detail", "Status", "Build", "Created", ""]}
          />

          {jobs.map((job) => {
            const templateName =
              job.type === "initialize"
                ? (templates.data?.data.find((t) => t._id === job.template)
                    ?.name ?? null)
                : null;

            return (
              <DataGridRow
                key={job._id}
                columns={HISTORY_COLUMNS}
                minWidth={HISTORY_MIN_WIDTH}
                className="text-[12.5px]"
                onClick={() => router.push(`/jobs/${job._id}` as Route)}
              >
                <div>
                  <JobTypeBadge type={job.type} />
                </div>
                <Truncate className="text-ink-2">
                  {jobDetail(job, templateName)}
                </Truncate>
                <div>
                  <StatusBadge status={job.status} className="text-[11px]" />
                </div>
                <div className="font-mono text-ink-3 text-[11.5px]">
                  {buildLabel(job)}
                </div>
                <RelativeTime iso={job.createdAt} className="text-ink-4 block" />
                <div>
                  {hasBuildNumber(job) && job.jobUrl ? (
                    <a
                      href={job.jobUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      onClick={(e) => e.stopPropagation()}
                      className="text-accent-soft hover:text-accent-soft-hover text-[11.5px] font-semibold"
                    >
                      Build ↗
                    </a>
                  ) : null}
                </div>
              </DataGridRow>
            );
          })}

          {jobs.length === 0 ? (
            <div className="text-ink-5 px-5 py-[34px] text-center text-[13px]">
              No jobs recorded for this microservice yet.
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

/** The full record, plus the inline editor for the repository URL pair. */
function RecordCard({
  service,
  lastDeploy,
  createdByLabel,
}: {
  service: MicroserviceResponseDto;
  lastDeploy?: DeployJobDto;
  createdByLabel: string;
}) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [editing, setEditing] = useState(false);
  const [sourceRepoUrl, setSourceRepoUrl] = useState("");
  const [configRepoUrl, setConfigRepoUrl] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const mutation = useMutation({
    mutationFn: () =>
      microservicesApi.updateByName(service.name, {
        sourceRepoUrl: sourceRepoUrl.trim(),
        configRepoUrl: configRepoUrl.trim(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.microservices });
      notify("Repository URLs updated");
      setEditing(false);
      setErrors([]);
    },
    onError: (error) => setErrors(toMessages(error)),
  });

  function startEdit() {
    setSourceRepoUrl(service.sourceRepoUrl ?? "");
    setConfigRepoUrl(service.configRepoUrl ?? "");
    setErrors([]);
    setEditing(true);
  }

  const fields: { key: string; value: string; dim?: boolean; link?: boolean }[] =
    [
      { key: "_id", value: service._id, dim: true },
      { key: "name", value: service.name },
      { key: "template", value: service.template },
      { key: "createdBy", value: createdByLabel },
      {
        key: "createdAt",
        value: service.createdAt ? absoluteTime(service.createdAt) : "null",
        dim: !service.createdAt,
      },
      {
        key: "lastDeploy",
        value: lastDeploy
          ? `${lastDeploy.targetEnv} · ${lastDeploy.version}`
          : service.lastDeploy
            ? service.lastDeploy
            : "null",
        dim: !service.lastDeploy,
      },
      {
        key: "sourceRepoUrl",
        value: service.sourceRepoUrl ?? "null",
        dim: !service.sourceRepoUrl,
        link: Boolean(service.sourceRepoUrl),
      },
      {
        key: "configRepoUrl",
        value: service.configRepoUrl ?? "null",
        dim: !service.configRepoUrl,
        link: Boolean(service.configRepoUrl),
      },
    ];

  return (
    <Card className="overflow-x-auto">
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-[13px]">
        <h2 className="font-display m-0 text-[17px] font-semibold">Record</h2>
        {!editing ? (
          <Button variant="link" onClick={startEdit}>
            Edit repos
          </Button>
        ) : null}
      </div>

      {fields.map((field) => (
        <div
          key={field.key}
          className="flex gap-[14px] border-t border-t-white/6 px-5 py-3"
        >
          <div className="text-ink-6 w-[104px] flex-none pt-[2px] text-[11px] font-bold tracking-[.05em] uppercase">
            {field.key}
          </div>
          <div
            className={`font-mono min-w-0 flex-1 text-[13px] break-all ${
              field.link
                ? "text-accent-soft"
                : field.dim
                  ? "text-ink-6"
                  : "text-ink"
            }`}
          >
            {field.value}
          </div>
        </div>
      ))}

      {editing ? (
        <div className="bg-accent/5 border-t border-t-white/6 px-5 py-4">
          <div className="font-mono text-ink-4 mb-[11px] text-[11.5px]">
            PATCH /api/microservices/{service.name}
          </div>

          <Label htmlFor="source-repo">sourceRepoUrl</Label>
          <TextInput
            id="source-repo"
            mono
            className="mb-3"
            value={sourceRepoUrl}
            onChange={(e) => setSourceRepoUrl(e.target.value)}
            placeholder="https://git.internal/svc/…"
          />

          <Label htmlFor="config-repo">configRepoUrl</Label>
          <TextInput
            id="config-repo"
            mono
            value={configRepoUrl}
            onChange={(e) => setConfigRepoUrl(e.target.value)}
            placeholder="https://git.internal/cfg/…"
          />

          <div className="text-ink-5 mt-[9px] text-[11.5px] leading-[1.5]">
            The update DTO requires both URLs together — send them as a pair.
          </div>

          <ValidationSummary messages={errors} />

          <div className="mt-[14px] flex gap-2">
            <Button
              variant="primary"
              loading={mutation.isPending}
              onClick={() => {
                if (mutation.isPending) return;
                const next: string[] = [];
                if (!sourceRepoUrl.trim().startsWith("http")) {
                  next.push("sourceRepoUrl must be a URL address");
                }
                if (!configRepoUrl.trim().startsWith("http")) {
                  next.push("configRepoUrl must be a URL address");
                }
                if (next.length > 0) {
                  setErrors(next);
                  return;
                }
                setErrors([]);
                mutation.mutate();
              }}
            >
              {mutation.isPending ? "Saving…" : "Save"}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
