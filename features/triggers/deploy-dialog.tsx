"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { Field, Label, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { useActingAs } from "@/lib/acting-as";
import { jobsApi } from "@/lib/api/resources";
import type { Environment } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { ENVIRONMENTS, environmentColor } from "@/lib/design/environment";
import { ServicePickerField } from "./service-picker-field";
import { useJobTrigger } from "./use-job-trigger";

export function DeployDialog({
  serviceId,
  onClose,
}: {
  serviceId?: string;
  onClose: () => void;
}) {
  const { actingAs } = useActingAs();
  const [service, setService] = useState(serviceId ?? "");
  const [targetEnv, setTargetEnv] = useState<Environment | "">("");
  const [version, setVersion] = useState("");
  const [digest, setDigest] = useState("");

  const trigger = useJobTrigger(
    () =>
      jobsApi.triggerDeploy({
        service,
        deployedBy: actingAs,
        targetEnv: targetEnv as Environment,
        version: version.trim(),
        digest: digest.trim() || "sha256:awaiting-build-metadata",
      }),
    {
      successMessage: (job) =>
        `Deploy to ${targetEnv} queued for ${job.serviceName}`,
      onSuccess: onClose,
    },
  );

  function handleSubmit() {
    const errors: string[] = [];
    if (!service) errors.push("microserviceId should not be empty");
    if (!version.trim()) errors.push("version should not be empty");
    if (!targetEnv) {
      errors.push(
        "targetEnv must be one of the following values: dev, staging, prod",
      );
    }
    if (!actingAs) errors.push("deployedBy should not be empty");
    trigger.submit(errors);
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Deploy a version"
      description="Deploys an already-built version to one environment."
      footer={
        <>
          <Button
            variant="primary"
            size="lg"
            loading={trigger.isPending}
            onClick={handleSubmit}
          >
            {trigger.isPending ? "Triggering…" : "Trigger deploy"}
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <EndpointHint>POST /api/jobs/deploy</EndpointHint>
        </>
      }
    >
      <ServicePickerField
        label="Microservice"
        value={service}
        onChange={setService}
      />

      <Label>Target environment</Label>
      <div
        role="radiogroup"
        aria-label="Target environment"
        className="mb-[18px] flex gap-2"
      >
        {ENVIRONMENTS.map((env) => {
          const selected = targetEnv === env;
          return (
            <button
              key={env}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTargetEnv(env)}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-field)] border py-[11px] text-[13px] font-semibold transition-colors",
                selected
                  ? "border-accent/50 bg-accent/14 text-ink"
                  : "text-ink-3 border-white/10 bg-white/4 hover:bg-white/8",
              )}
            >
              <span
                aria-hidden
                className="size-2 rounded-[2px]"
                style={{ background: environmentColor(env) }}
              />
              {env}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Version" htmlFor="deploy-version">
          <TextInput
            id="deploy-version"
            mono
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="1.4.2"
          />
        </Field>
        <Field label="Digest" htmlFor="deploy-digest">
          <TextInput
            id="deploy-digest"
            mono
            value={digest}
            onChange={(e) => setDigest(e.target.value)}
            placeholder="sha256:…"
          />
        </Field>
      </div>

      <ValidationSummary messages={trigger.errors} />
    </Dialog>
  );
}
