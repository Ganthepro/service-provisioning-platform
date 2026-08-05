"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { Field, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { jobsApi } from "@/lib/api/resources";
import { ServicePickerField } from "./service-picker-field";
import { useJobTrigger } from "./use-job-trigger";

export function BuildDialog({
  serviceId,
  onClose,
}: {
  serviceId?: string;
  onClose: () => void;
}) {
  const [service, setService] = useState(serviceId ?? "");
  const [version, setVersion] = useState("");
  const [branch, setBranch] = useState("main");

  const trigger = useJobTrigger(
    () =>
      jobsApi.triggerBuild({
        microserviceId: service,
        version: version.trim(),
        branch: branch.trim() || "main",
      }),
    {
      successMessage: (job) => `Build job queued for ${job.serviceName}`,
      onSuccess: onClose,
    },
  );

  function handleSubmit() {
    const errors: string[] = [];
    if (!service) errors.push("microserviceId should not be empty");
    if (!version.trim()) errors.push("version should not be empty");
    trigger.submit(errors);
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Trigger a build"
      description="Builds an image for a version of the service. Jenkins reports the build number back on the job."
      footer={
        <>
          <Button
            variant="primary"
            size="lg"
            loading={trigger.isPending}
            onClick={handleSubmit}
          >
            {trigger.isPending ? "Triggering…" : "Trigger build"}
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <EndpointHint>POST /api/jobs/build</EndpointHint>
        </>
      }
    >
      <ServicePickerField
        label="Microservice"
        value={service}
        onChange={setService}
      />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Version" htmlFor="build-version">
          <TextInput
            id="build-version"
            mono
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="1.4.2"
          />
        </Field>
        <Field label="Branch" htmlFor="build-branch">
          <TextInput
            id="build-branch"
            mono
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="main"
          />
        </Field>
      </div>

      <ValidationSummary messages={trigger.errors} />
    </Dialog>
  );
}
