"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { Label, TextInput } from "@/components/ui/input";
import { ValidationSummary } from "@/components/ui/states";
import { microserviceLookupOptions } from "@/lib/api/queries";
import { jobsApi } from "@/lib/api/resources";
import { ServicePickerField } from "./service-picker-field";
import { useJobTrigger } from "./use-job-trigger";

export function DestroyDialog({
  serviceId,
  onClose,
}: {
  serviceId?: string;
  onClose: () => void;
}) {
  const [service, setService] = useState(serviceId ?? "");
  const [confirm, setConfirm] = useState("");

  const { data } = useQuery(microserviceLookupOptions());
  const target = data?.data.find((s) => s._id === service) ?? null;

  const trigger = useJobTrigger(
    () => jobsApi.triggerDestroy({ microserviceId: service }),
    {
      successMessage: (job) => `Destroy job queued for ${job.serviceName}`,
      onSuccess: onClose,
    },
  );

  function handleSubmit() {
    const errors: string[] = [];
    if (!service || !target) {
      errors.push("microserviceId should not be empty");
    } else if (confirm !== target.name) {
      errors.push("Type the microservice name exactly to confirm.");
    }
    trigger.submit(errors);
  }

  const confirmTarget = target?.name ?? "the service name";

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Destroy a microservice"
      description="Irreversible. Pick the service, then type its name."
      footer={
        <>
          <Button
            variant="danger-solid"
            size="lg"
            loading={trigger.isPending}
            onClick={handleSubmit}
          >
            {trigger.isPending ? "Triggering…" : "Trigger destroy"}
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <EndpointHint>POST /api/jobs/destroy</EndpointHint>
        </>
      }
    >
      <ServicePickerField
        label="Microservice to destroy"
        value={service}
        onChange={(id) => {
          setService(id);
          setConfirm("");
        }}
      />

      <div className="border-danger/24 mb-[18px] rounded-[var(--radius-field-lg)] border bg-[rgb(255_95_109_/_0.08)] px-[15px] py-[13px]">
        <div className="text-danger-softer text-[12.5px] leading-[1.55]">
          Tears the microservice down and deletes its record. Once the job
          reaches <span className="font-mono">success</span> the microservice is
          gone from the API.
        </div>
      </div>

      <Label htmlFor="destroy-confirm">
        Type <span className="font-mono text-danger-soft">{confirmTarget}</span>{" "}
        to confirm
      </Label>
      <TextInput
        id="destroy-confirm"
        mono
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder={confirmTarget}
        autoComplete="off"
        className="focus:border-danger"
      />

      <ValidationSummary messages={trigger.errors} />
    </Dialog>
  );
}
