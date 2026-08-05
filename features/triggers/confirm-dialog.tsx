"use client";

import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { ValidationSummary } from "@/components/ui/states";
import { toMessages } from "@/lib/api/errors";
import { useAsyncAction } from "@/lib/hooks/use-mutation";
import { notify, type ConfirmRequest } from "@/lib/store/ui.store";

/**
 * The confirmation step every destructive action goes through.
 *
 * Deliberately not a Formik form: it has no fields, so a schema and a
 * `<Form>` would be pure ceremony over one async button.
 */
export function ConfirmDialog({
  request,
  onClose,
}: {
  request: ConfirmRequest;
  onClose: () => void;
}) {
  const action = useAsyncAction(async () => {
    await request.action();
    notify(request.doneMessage);
    onClose();
    request.onDone?.();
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
            loading={action.isPending}
            onClick={() => {
              // useAsyncAction rethrows so form callers can map field errors;
              // here the error is already in `action.error`.
              void action.mutate().catch(() => {});
            }}
          >
            {action.isPending ? "Deleting…" : (request.confirmLabel ?? "Delete")}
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

      <ValidationSummary
        messages={action.error ? toMessages(action.error) : []}
      />
    </Dialog>
  );
}
