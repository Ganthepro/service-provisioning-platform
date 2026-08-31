"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Form, Formik } from "formik";
import { useState } from "react";
import { FormErrors, TextField } from "@/components/form/fields";
import { Chip, JobTypeBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataGridHeader, DataGridRow } from "@/components/ui/data-grid";
import { RelativeTime } from "@/components/ui/relative-time";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { PollIndicator } from "@/features/jobs/poll-indicator";
import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { PodsPanel } from "./pods-panel";
import { openModal } from "@/lib/store/ui.store";
import { useJobs } from "@/lib/hooks/use-jobs";
import { useMicroservice } from "@/lib/hooks/use-microservices";
import { USER_LOOKUP_QUERY, useUsers } from "@/lib/hooks/use-users";
import { mapApiError } from "@/lib/api/errors";
import { microservicesApi } from "@/lib/api/resources";
import { invalidateMicroservices } from "@/lib/store/microservice.store";
import { notify } from "@/lib/store/ui.store";
import {
  microserviceReposSchema,
  type MicroserviceReposValues,
} from "@/features/triggers/schemas";
import type { Microservice } from "@/lib/api/types";
import { buildLabel, hasBuildNumber, userLabel } from "@/lib/format";

// No Detail column: it was built from `targetEnv`/`version`/`branch`, none of
// which `JobResponseDto` returns.
const HISTORY_COLUMNS = "86px 110px 62px minmax(120px,1fr) 58px";
const HISTORY_MIN_WIDTH = 484;

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
const HISTORY_COLUMN_LABELS = ["Type", "Status", "Build", "Created", ""] as const;

export function MicroserviceDetail({ id }: { id: string }) {
  const router = useRouter();
  const open = openModal;
  const users = useUsers(USER_LOOKUP_QUERY);

  const serviceQuery = useMicroservice(id);
  const service = serviceQuery.data;

  // A dependent fetch: the history is filtered by *name*, which is only known
  // once the service resolves — `?service=<id>` returns 0 rows. `null` until
  // then, which the hook reads as "skip".
  const jobsQuery = useJobs(
    service
      ? { serviceName: service.name, limit: 50, sort: "-createdAt" }
      : null,
  );
  const jobs = jobsQuery.items;
  const liveCount = jobsQuery.pollingCount;

  const header = (
    <PageHeader
      title={service?.name ?? "Microservice"}
      breadcrumb={{ href: "/microservices", label: "Microservices" }}
    />
  );

  if (serviceQuery.error?.statusCode === 404) {
    return (
      <>
        {header}
        <PageBody>
          <EmptyState
            title="Microservice not found"
            body="The record was deleted, or the id no longer resolves."
          />
        </PageBody>
      </>
    );
  }

  if (!service) {
    return (
      <>
        {header}
        <PageBody>
          {serviceQuery.isError && serviceQuery.error ? (
            <ErrorState
              status={serviceQuery.error.statusCode}
              messages={serviceQuery.error.messages}
              path={serviceQuery.error.path}
              onRetry={serviceQuery.refetch}
            />
          ) : (
            <ListSkeleton rows={5} />
          )}
        </PageBody>
      </>
    );
  }

  return (
    <>
      {header}
      <PageBody>
        <div className="animate-[var(--animate-rise)]">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-[18px]">
            <div className="flex min-w-0 flex-wrap items-center gap-[11px]">
              <Chip>{service.template}</Chip>
              <span className="text-ink-5 text-[12.5px]">
                created by{" "}
                <span className="text-ink-2">
                  {userLabel(service.createdBy, users.items)}
                </span>
              </span>
              <span className="font-mono text-ink-7 text-[11.5px]">
                {service._id}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-none">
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
                onClick={() =>
                  open({ kind: "destroy", serviceId: service._id })
                }
              >
                Destroy
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 sm:[grid-template-columns:repeat(auto-fit,minmax(430px,1fr))]">
            <RecordCard
              service={service}
              createdByLabel={userLabel(service.createdBy, users.items)}
            />

            <Card className="overflow-x-auto">
              <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-[13px]">
                <div className="min-w-0">
                  <h2 className="font-display m-0 text-[17px] font-semibold">
                    Job history
                  </h2>
                  <div className="font-mono text-ink-5 mt-[3px] text-[11.5px]">
                    GET /api/jobs?serviceName={service.name}
                  </div>
                </div>
                <PollIndicator liveCount={liveCount} noun="job" />
              </div>

              <DataGridHeader
                columns={HISTORY_COLUMNS}
                minWidth={HISTORY_MIN_WIDTH}
                className="border-t border-t-white/7"
                labels={[...HISTORY_COLUMN_LABELS]}
              />

              {jobs.map((job) => {
                return (
                  <DataGridRow
                    key={job._id}
                    columns={HISTORY_COLUMNS}
                    minWidth={HISTORY_MIN_WIDTH}
                    className="text-[12.5px]"
                    onClick={() => router.push(`/jobs/${job._id}` as Route)}
                    cells={[
                      {
                        label: HISTORY_COLUMN_LABELS[0],
                        primary: true,
                        content: <JobTypeBadge type={job.type} />,
                      },
                      {
                        label: HISTORY_COLUMN_LABELS[1],
                        leading: true,
                        content: (
                          <StatusBadge status={job.status} className="text-[11px]" />
                        ),
                      },
                      {
                        label: HISTORY_COLUMN_LABELS[2],
                        content: (
                          <div className="font-mono text-ink-3 text-[11.5px]">
                            {buildLabel(job)}
                          </div>
                        ),
                      },
                      {
                        label: HISTORY_COLUMN_LABELS[3],
                        content: (
                          <RelativeTime
                            iso={job.createdAt}
                            className="text-ink-4 block"
                          />
                        ),
                      },
                      {
                        label: HISTORY_COLUMN_LABELS[4],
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

              {jobs.length === 0 ? (
                <div className="text-ink-5 px-5 py-[34px] text-center text-[13px]">
                  No jobs recorded for this microservice yet.
                </div>
              ) : null}
            </Card>

            <PodsPanel serviceName={service.name} />
          </div>
        </div>
      </PageBody>
    </>
  );
}

/** The full record, plus the inline editor for the repository URL pair. */
function RecordCard({
  service,
  createdByLabel,
}: {
  service: Microservice;
  createdByLabel: string;
}) {
  const [editing, setEditing] = useState(false);

  const fields: {
    key: string;
    value: string;
    dim?: boolean;
    link?: boolean;
  }[] = [
    { key: "_id", value: service._id, dim: true },
    { key: "name", value: service.name },
    { key: "template", value: service.template },
    { key: "createdBy", value: createdByLabel },
    // No createdAt row: MicroserviceResponseDto has no such field.
    {
      key: "lastDeploy",
      value: service.lastDeploy ?? "null",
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
          <Button variant="link" onClick={() => setEditing(true)}>
            Edit repos
          </Button>
        ) : null}
      </div>

      {fields.map((field) => (
        <div
          key={field.key}
          className="flex flex-col gap-1 border-t border-t-white/6 px-5 py-3 sm:flex-row sm:gap-[14px]"
        >
          <div className="text-ink-6 w-full pt-[2px] text-[11px] font-bold tracking-[.05em] uppercase sm:w-[104px] sm:flex-none">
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
        <ReposEditor service={service} onDone={() => setEditing(false)} />
      ) : null}
    </Card>
  );
}

const REPOS_FORM_ID = "microservice-repos-form";
const REPOS_FIELDS = ["sourceRepoUrl", "configRepoUrl"];

/**
 * Both URLs go together — the update DTO requires the pair, so the schema
 * marks both required rather than letting one be sent alone.
 */
function ReposEditor({
  service,
  onDone,
}: {
  service: Microservice;
  onDone: () => void;
}) {
  return (
    <Formik<MicroserviceReposValues>
      initialValues={{
        sourceRepoUrl: service.sourceRepoUrl ?? "",
        configRepoUrl: service.configRepoUrl ?? "",
      }}
      validationSchema={microserviceReposSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined);
        try {
          await microservicesApi.updateByName(service.name, values);
          invalidateMicroservices();
          notify("Repository URLs updated");
          onDone();
        } catch (error) {
          const mapped = mapApiError(error, REPOS_FIELDS);
          helpers.setErrors(mapped.fields);
          helpers.setTouched(
            Object.fromEntries(REPOS_FIELDS.map((field) => [field, true])),
            false,
          );
          helpers.setStatus({ form: mapped.form });
        }
      }}
    >
      {(formik) => (
        <div className="bg-accent/5 border-t border-t-white/6 px-5 py-4">
          <div className="font-mono text-ink-4 mb-[11px] text-[11.5px]">
            PATCH /api/microservices/{service.name}
          </div>

          <Form id={REPOS_FORM_ID}>
            <TextField
              name="sourceRepoUrl"
              label="sourceRepoUrl"
              mono
              placeholder="https://git.internal/svc/…"
              className="mb-3"
            />
            <TextField
              name="configRepoUrl"
              label="configRepoUrl"
              mono
              placeholder="https://git.internal/cfg/…"
            />

            <div className="text-ink-5 mt-[9px] text-[11.5px] leading-[1.5]">
              The update DTO requires both URLs together — send them as a pair.
            </div>

            <FormErrors />

            <div className="mt-[14px] flex gap-2">
              <Button
                type="submit"
                form={REPOS_FORM_ID}
                variant="primary"
                loading={formik.isSubmitting}
              >
                {formik.isSubmitting ? "Saving…" : "Save"}
              </Button>
              <Button variant="ghost" onClick={onDone}>
                Cancel
              </Button>
            </div>
          </Form>
        </div>
      )}
    </Formik>
  );
}
