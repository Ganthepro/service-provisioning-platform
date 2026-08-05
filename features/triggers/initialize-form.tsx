"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterPicker } from "@/components/ui/filter-picker";
import { Field, Label, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { useActingAs } from "@/lib/acting-as";
import { templateLookupOptions } from "@/lib/api/queries";
import { jobsApi } from "@/lib/api/resources";
import { initials } from "@/lib/format";
import { useJobTrigger } from "./use-job-trigger";

const SERVICE_NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * The preferred path for creating a microservice: it writes the record *and*
 * kicks off provisioning. The bare `POST /api/microservices` only writes a
 * record, which is why the console never offers it.
 */
export function InitializeForm() {
  const { actingAs, actingUser } = useActingAs();
  const { data: templates, isLoading } = useQuery(templateLookupOptions());

  const [serviceName, setServiceName] = useState("");
  const [templateId, setTemplateId] = useState("");

  const trigger = useJobTrigger(
    () =>
      jobsApi.triggerInitialize({
        serviceName: serviceName.trim(),
        templateId,
        createdBy: actingAs,
      }),
    { successMessage: (job) => `Initialize job queued for ${job.serviceName}` },
  );

  function handleSubmit() {
    const errors: string[] = [];
    const name = serviceName.trim();
    if (!name) errors.push("serviceName should not be empty");
    else if (!SERVICE_NAME_PATTERN.test(name)) {
      errors.push("serviceName must be lowercase and hyphenated");
    }
    if (!templateId) errors.push("templateId must be a mongodb id");
    if (!actingAs) errors.push("createdBy should not be empty");
    trigger.submit(errors);
  }

  return (
    <div className="max-w-[760px] animate-[var(--animate-rise)]">
      <Card className="rounded-[var(--radius-modal)] px-7 py-[26px]">
        <h2 className="font-display m-0 mb-1 text-[21px] font-semibold">
          Initialize a microservice
        </h2>
        <p className="text-ink-5 m-0 mb-6 text-[13.5px] leading-[1.5]">
          Scaffolds the service from a template and creates its record. Use this
          path — the bare <span className="font-mono">POST /api/microservices</span>{" "}
          only writes a record and provisions nothing.
        </p>

        <Field
          label="Service name"
          htmlFor="init-name"
          hint={
            <>
              Lowercase and hyphenated. Becomes{" "}
              <span className="font-mono">serviceName</span> on every job that
              follows.
            </>
          }
          className="mb-[22px]"
        >
          <TextInput
            id="init-name"
            mono
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="billing-api"
            className="rounded-[var(--radius-field)] px-[14px] py-3 text-sm"
            autoComplete="off"
          />
        </Field>

        <Label>Template</Label>
        <FilterPicker
          ariaLabel="Template"
          value={templateId}
          onChange={setTemplateId}
          options={(templates?.data ?? []).map((template) => ({
            value: template._id,
            label: template.name,
            sub: template.repositoryUrl,
          }))}
          filterPlaceholder="Filter templates"
          emptyMessage={
            isLoading ? "Loading templates…" : "No template matches that filter."
          }
        />

        <div className="bg-canvas border-line-2 mt-[22px] flex items-center gap-[10px] rounded-[var(--radius-field-lg)] border px-[15px] py-[13px]">
          <span
            aria-hidden
            className="bg-accent/18 text-accent-soft flex size-7 flex-none items-center justify-center rounded-full text-[11.5px] font-bold"
          >
            {actingUser ? initials(actingUser) : "··"}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-ink text-[13px] font-semibold">
              {actingUser
                ? `${actingUser.firstname} ${actingUser.lastname}`
                : "—"}
            </div>
            <div className="font-mono text-ink-5 text-[11px]">
              createdBy: {actingAs || "—"}
            </div>
          </div>
          <span className="text-ink-6 flex-none text-[11.5px]">
            from the acting-as picker
          </span>
        </div>

        <ValidationSummary messages={trigger.errors} />

        <div className="mt-6 flex items-center gap-3">
          <Button
            variant="primary"
            loading={trigger.isPending}
            onClick={handleSubmit}
            className="rounded-[var(--radius-field)] px-5 py-3 text-sm"
          >
            {trigger.isPending ? "Triggering…" : "Initialize service"}
          </Button>
          <span className="font-mono text-ink-6 text-[11.5px]">
            POST /api/jobs/initialize
          </span>
        </div>
      </Card>
    </div>
  );
}
