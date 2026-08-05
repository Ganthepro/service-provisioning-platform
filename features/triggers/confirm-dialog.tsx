"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { ValidationSummary } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type { ConfirmRequest } from "./trigger-modal-provider";
import { toMessages } from "./use-job-trigger";

/**
 * The confirmation step every destructive action goes through. The caller
 * supplies the copy, the endpoint line and the action itself, so one dialog
 * covers deleting a template, a user and a job record.
 */
export function ConfirmDialog({
  request,
  onClose,
}: {
  request: ConfirmRequest;
  onClose: () => void;
}) {
  const { notify } = useToast();
  const [errors, setErrors] = useState<string[]>([]);

  const mutation = useMutation({
    mutationFn: () => request.action(),
    onSuccess: () => {
      notify(request.doneMessage);
      onClose();
      request.onDone?.();
    },
    onError: (error) => setErrors(toMessages(error)),
  });

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={request.title}
      description={request.description}
      footer={
        <>
          <Button
            variant="danger-solid"
            size="lg"
            loading={mutation.isPending}
            onClick={() => !mutation.isPending && mutation.mutate()}
          >
            {mutation.isPending
              ? "Deleting…"
              : (request.confirmLabel ?? "Delete")}
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <EndpointHint>{request.endpoint}</EndpointHint>
        </>
      }
    >
      <div className="border-danger/24 rounded-[var(--radius-field-lg)] border bg-[rgb(255_95_109_/_0.08)] px-[15px] py-[13px]">
        <div className="text-danger-softer text-[13px] leading-[1.55]">
          {request.body}
        </div>
        <div className="font-mono text-danger-soft mt-[9px] text-[11.5px]">
          {request.endpoint}
        </div>
      </div>

      <ValidationSummary messages={errors} />
    </Dialog>
  );
}
