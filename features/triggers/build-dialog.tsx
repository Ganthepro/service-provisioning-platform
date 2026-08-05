"use client";

import { Form, Formik } from "formik";
import { PickerField, FormErrors, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { mapApiError } from "@/lib/api/errors";
import { jobsApi } from "@/lib/api/resources";
import { useJobTrigger } from "@/lib/hooks/use-job-trigger";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import { buildJobSchema, type BuildJobValues } from "./schemas";

const FORM_ID = "build-job-form";
const FIELDS = ["microserviceId", "version", "branch"];

export function BuildDialog({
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
    <Formik<BuildJobValues>
      initialValues={{
        microserviceId: serviceId ?? "",
        version: "",
        branch: "main",
      }}
      validationSchema={buildJobSchema}
      onSubmit={async (values, helpers) => {
        // Clear any 400 from the previous attempt: Formik does not.
        helpers.setStatus(undefined);
        try {
          const job = await jobsApi.triggerBuild(values);
          onClose();
          onTriggered(job, `Build job queued for ${job.serviceName}`);
        } catch (error) {
          // Formik rethrows a rejected onSubmit, which would surface as an
          // unhandled rejection and the Next dev overlay. Always catch.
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
      {(formik) => (
        <Dialog
          open
          onOpenChange={(next) => !next && onClose()}
          title="Trigger a build"
          description="Builds an image for a version of the service. Jenkins reports the build number back on the job."
          footer={
            <>
              {/* `form=` associates the button with the form across Radix's
                  portal, so Enter-to-submit keeps working. */}
              <Button
                type="submit"
                form={FORM_ID}
                variant="primary"
                size="lg"
                loading={formik.isSubmitting}
              >
                {formik.isSubmitting ? "Triggering…" : "Trigger build"}
              </Button>
              <Button variant="ghost" size="lg" onClick={onClose}>
                Cancel
              </Button>
              <EndpointHint>POST /api/jobs/build</EndpointHint>
            </>
          }
        >
          <Form id={FORM_ID}>
            <PickerField
              name="microserviceId"
              label="Microservice"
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

            <div className="grid grid-cols-2 gap-3">
              <TextField name="version" label="Version" mono placeholder="1.4.2" />
              <TextField name="branch" label="Branch" mono placeholder="main" />
            </div>

            <FormErrors />
          </Form>
        </Dialog>
      )}
    </Formik>
  );
}
