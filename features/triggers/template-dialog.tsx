"use client";

import { Form, Formik } from "formik";
import { FormErrors, TextField } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { mapApiError } from "@/lib/api/errors";
import { templatesApi } from "@/lib/api/resources";
import type { Template } from "@/lib/api/types";
import { invalidateMicroservices } from "@/lib/store/microservice.store";
import { invalidateTemplates } from "@/lib/store/template.store";
import { notify } from "@/lib/store/ui.store";
import { templateSchema, type TemplateValues } from "./schemas";

const FORM_ID = "template-form";
const FIELDS = ["name", "repositoryUrl"];

export function TemplateDialog({
  template,
  onClose,
}: {
  template?: Template;
  onClose: () => void;
}) {
  const isEdit = Boolean(template);

  return (
    <Formik<TemplateValues>
      initialValues={{
        name: template?.name ?? "",
        repositoryUrl: template?.repositoryUrl ?? "",
      }}
      validationSchema={templateSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined);
        try {
          if (template) await templatesApi.update(template._id, values);
          else await templatesApi.create(values);

          invalidateTemplates();
          // A renamed template changes the name carried on every microservice.
          invalidateMicroservices();
          notify(isEdit ? "Template updated" : "Template created");
          onClose();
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
        <Dialog
          open
          onOpenChange={(next) => !next && onClose()}
          title={isEdit ? "Edit template" : "New template"}
          description={
            isEdit
              ? "PATCH sends name and repositoryUrl together."
              : "A template is the repository a microservice is scaffolded from."
          }
          footer={
            <>
              <Button
                type="submit"
                form={FORM_ID}
                variant="primary"
                size="lg"
                loading={formik.isSubmitting}
              >
                {formik.isSubmitting
                  ? "Saving…"
                  : isEdit
                    ? "Save template"
                    : "Create template"}
              </Button>
              <Button variant="ghost" size="lg" onClick={onClose}>
                Cancel
              </Button>
              <EndpointHint>
                {isEdit
                  ? `PATCH /api/templates/${template?._id}`
                  : "POST /api/templates"}
              </EndpointHint>
            </>
          }
        >
          <Form id={FORM_ID}>
            <TextField
              name="name"
              label="Name"
              placeholder="nestjs-service-template"
              className="mb-4"
            />
            <TextField
              name="repositoryUrl"
              label="Repository URL"
              mono
              placeholder="https://git.internal/platform/…"
            />
            <FormErrors />
          </Form>
        </Dialog>
      )}
    </Formik>
  );
}
