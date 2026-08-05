"use client";

import { Form, Formik } from "formik";
import { FormErrors, PickerField, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { mapApiError } from "@/lib/api/errors";
import { jobsApi } from "@/lib/api/resources";
import { useActingAs } from "@/lib/hooks/use-acting-as";
import { useJobTrigger } from "@/lib/hooks/use-job-trigger";
import {
  TEMPLATE_LOOKUP_QUERY,
  useTemplates,
} from "@/lib/hooks/use-templates";
import { initials } from "@/lib/format";
import { initializeJobSchema, type InitializeJobValues } from "./schemas";

const FORM_ID = "initialize-job-form";
const FIELDS = ["serviceName", "templateId", "createdBy"];

/**
 * The preferred path for creating a microservice: it writes the record *and*
 * kicks off provisioning. The bare `POST /api/microservices` only writes a
 * record, which is why the console never offers it.
 */
export function InitializeForm() {
  const onTriggered = useJobTrigger();
  const { actingAs, actingUser } = useActingAs();
  const { items: templates, isLoading } = useTemplates(TEMPLATE_LOOKUP_QUERY);

  return (
    <div className="max-w-[760px] animate-[var(--animate-rise)]">
      <Formik<InitializeJobValues>
        initialValues={{ serviceName: "", templateId: "", createdBy: actingAs }}
        // `createdBy` follows the acting-as picker, which can resolve after
        // the first render once the users list lands.
        enableReinitialize
        validationSchema={initializeJobSchema}
        onSubmit={async (values, helpers) => {
          helpers.setStatus(undefined);
          try {
            const job = await jobsApi.triggerInitialize(values);
            onTriggered(job, `Initialize job queued for ${job.serviceName}`);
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
        {(formik) => (
          <Card className="rounded-[var(--radius-modal)] px-7 py-[26px]">
            <h2 className="font-display m-0 mb-1 text-[21px] font-semibold">
              Initialize a microservice
            </h2>
            <p className="text-ink-5 m-0 mb-6 text-[13.5px] leading-[1.5]">
              Scaffolds the service from a template and creates its record. Use
              this path — the bare{" "}
              <span className="font-mono">POST /api/microservices</span> only
              writes a record and provisions nothing.
            </p>

            <Form id={FORM_ID}>
              <TextField
                name="serviceName"
                label="Service name"
                mono
                placeholder="billing-api"
                autoComplete="off"
                className="mb-[22px]"
                inputClassName="rounded-[var(--radius-field)] px-[14px] py-3 text-sm"
                hint={
                  <>
                    Lowercase and hyphenated. Becomes{" "}
                    <span className="font-mono">serviceName</span> on every job
                    that follows.
                  </>
                }
              />

              <PickerField
                name="templateId"
                label="Template"
                options={templates.map((template) => ({
                  value: template._id,
                  label: template.name,
                  sub: template.repositoryUrl,
                }))}
                filterPlaceholder="Filter templates"
                emptyMessage={
                  isLoading
                    ? "Loading templates…"
                    : "No template matches that filter."
                }
                className="mb-0"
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

              <FormErrors />

              <div className="mt-6 flex items-center gap-3">
                <Button
                  type="submit"
                  form={FORM_ID}
                  variant="primary"
                  loading={formik.isSubmitting}
                  className="rounded-[var(--radius-field)] px-5 py-3 text-sm"
                >
                  {formik.isSubmitting ? "Triggering…" : "Initialize service"}
                </Button>
                <span className="font-mono text-ink-6 text-[11.5px]">
                  POST /api/jobs/initialize
                </span>
              </div>
            </Form>
          </Card>
        )}
      </Formik>
    </div>
  );
}
