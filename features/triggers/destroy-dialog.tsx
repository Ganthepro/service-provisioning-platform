"use client";

import { Form, Formik } from "formik";
import { FormErrors, PickerField, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { mapApiError } from "@/lib/api/errors";
import { jobsApi } from "@/lib/api/resources";
import { useJobTrigger } from "@/lib/hooks/use-job-trigger";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import {
  confirmMatchesServiceName,
  destroyJobSchema,
  type DestroyJobValues,
} from "./schemas";

const FORM_ID = "destroy-job-form";
const FIELDS = ["microserviceId", "confirm"];

export function DestroyDialog({
  serviceId,
  onClose,
}: {
  serviceId?: string;
  onClose: () => void;
}) {
  const onTriggered = useJobTrigger();
  const { items: services, isLoading } = useMicroservices(
    MICROSERVICE_LOOKUP_QUERY,
  );

  return (
    <Formik<DestroyJobValues>
      initialValues={{ microserviceId: serviceId ?? "", confirm: "" }}
      validationSchema={destroyJobSchema}
      // The type-to-confirm rule needs the selected service's name, which the
      // schema cannot reach. Formik merges these errors with the schema's.
      validate={(values) =>
        confirmMatchesServiceName(
          values,
          services.find((service) => service._id === values.microserviceId)
            ?.name,
        )
      }
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined);
        try {
          const job = await jobsApi.triggerDestroy({
            microserviceId: values.microserviceId,
          });
          onClose();
          onTriggered(job, `Destroy job queued for ${job.serviceName}`);
        } catch (error) {
          const mapped = mapApiError(error, FIELDS);
          helpers.setErrors(mapped.fields);
          helpers.setTouched(
            Object.fromEntries(FIELDS.map((field) => [field, true])),
            false,
          );
          helpers.setStatus({ form: mapped.form });
        }
      }}
    >
      {(formik) => {
        const target = services.find(
          (service) => service._id === formik.values.microserviceId,
        );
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
                  type="submit"
                  form={FORM_ID}
                  variant="danger-solid"
                  size="lg"
                  loading={formik.isSubmitting}
                >
                  {formik.isSubmitting ? "Triggering…" : "Trigger destroy"}
                </Button>
                <Button variant="ghost" size="lg" onClick={onClose}>
                  Cancel
                </Button>
                <EndpointHint>POST /api/jobs/destroy</EndpointHint>
              </>
            }
          >
            <Form id={FORM_ID}>
              <PickerField
                name="microserviceId"
                label="Microservice to destroy"
                options={services.map((service) => ({
                  value: service._id,
                  label: service.name,
                  sub: service.template,
                }))}
                filterPlaceholder="Filter microservices"
                emptyMessage={
                  isLoading
                    ? "Loading microservices…"
                    : "No microservice matches that filter."
                }
                maxHeightClassName="max-h-[152px]"
                monoLabel
              />

              <div className="border-danger/24 mb-[18px] rounded-[var(--radius-field-lg)] border bg-[rgb(255_95_109_/_0.08)] px-[15px] py-[13px]">
                <div className="text-danger-softer text-[12.5px] leading-[1.55]">
                  Tears the microservice down and deletes its record. Once the
                  job reaches <span className="font-mono">success</span> the
                  microservice is gone from the API.
                </div>
              </div>

              <TextField
                name="confirm"
                label={
                  <>
                    Type{" "}
                    <span className="font-mono text-danger-soft">
                      {confirmTarget}
                    </span>{" "}
                    to confirm
                  </>
                }
                mono
                placeholder={confirmTarget}
                autoComplete="off"
                inputClassName="focus:border-danger"
              />

              <FormErrors />
            </Form>
          </Dialog>
        );
      }}
    </Formik>
  );
}
