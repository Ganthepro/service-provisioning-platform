"use client";

import { Form, Formik, useFormikContext } from "formik";
import {
  FormErrors,
  PickerField,
  RadioGroupField,
  TextField,
} from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Dialog, EndpointHint } from "@/components/ui/dialog";
import { mapApiError } from "@/lib/api/errors";
import { jobsApi } from "@/lib/api/resources";
import type { Environment, Microservice } from "@/lib/api/types";
import { ENVIRONMENTS, environmentColor } from "@/lib/design/environment";
import { useActingAs } from "@/lib/hooks/use-acting-as";
import { useImageVersions } from "@/lib/hooks/use-image-versions";
import { useJobTrigger } from "@/lib/hooks/use-job-trigger";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import { deployJobSchema, type DeployJobValues } from "./schemas";

const FORM_ID = "deploy-job-form";
const FIELDS = ["service", "deployedBy", "targetEnv", "version", "digest"];

/** Sent when the operator leaves the digest blank. */
const PLACEHOLDER_DIGEST = "sha256:awaiting-build-metadata";

export function DeployDialog({
  serviceId,
  onClose,
}: {
  serviceId?: string;
  onClose: () => void;
}) {
  const onTriggered = useJobTrigger();
  const { actingAs } = useActingAs();
  const { items: services, isLoading } = useMicroservices(
    MICROSERVICE_LOOKUP_QUERY,
  );

  return (
    <Formik<DeployJobValues>
      initialValues={{
        service: serviceId ?? "",
        // Not a visible field — it comes from the acting-as picker. It is in
        // the form so the schema can reject an unresolved user, and so a
        // server complaint about `deployedBy` has somewhere to land.
        deployedBy: actingAs,
        targetEnv: "" as Environment,
        version: "",
        digest: "",
      }}
      enableReinitialize
      validationSchema={deployJobSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined);
        try {
          const job = await jobsApi.triggerDeploy({
            ...values,
            targetEnv: values.targetEnv as Environment,
            digest: values.digest.trim() || PLACEHOLDER_DIGEST,
          });
          onClose();
          onTriggered(
            job,
            `Deploy to ${values.targetEnv} queued for ${job.serviceName}`,
          );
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
          title="Deploy a version"
          description="Deploys an already-built version to one environment."
          footer={
            <>
              <Button
                type="submit"
                form={FORM_ID}
                variant="primary"
                size="lg"
                loading={formik.isSubmitting}
              >
                {formik.isSubmitting ? "Triggering…" : "Trigger deploy"}
              </Button>
              <Button variant="ghost" size="lg" onClick={onClose}>
                Cancel
              </Button>
              <EndpointHint>POST /api/jobs/deploy</EndpointHint>
            </>
          }
        >
          <Form id={FORM_ID}>
            <PickerField
              name="service"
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

            <RadioGroupField
              name="targetEnv"
              label="Target environment"
              options={ENVIRONMENTS.map((env) => ({
                value: env,
                label: env,
                dot: environmentColor(env),
              }))}
            />

            <VersionField services={services} />

            <TextField
              name="digest"
              label="Digest"
              mono
              placeholder="sha256:…"
              hint="Filled in from the tag you pick; the deploy DTO sends it alongside the version."
            />

            <FormErrors />
          </Form>
        </Dialog>
      )}
    </Formik>
  );
}

/**
 * The version picker, listing the tags actually published to GHCR.
 *
 * A separate component so it can read `values.service` through
 * `useFormikContext` — the package name is the selected microservice's name,
 * which is only known once one is chosen. Picking a tag also fills in the
 * digest, because the same registry response carries both and asking an
 * operator to copy a `sha256:…` by hand is how the wrong image gets deployed.
 */
function VersionField({ services }: { services: readonly Microservice[] }) {
  const { values, setFieldValue } = useFormikContext<DeployJobValues>();
  const service = services.find((item) => item._id === values.service);
  const versions = useImageVersions(service?.name ?? null);

  // No token configured: the console cannot offer a list, so it gets out of
  // the way rather than blocking the deploy behind a lookup that will not work.
  if (versions.isUnavailable) {
    return (
      <TextField
        name="version"
        label="Version"
        mono
        placeholder="1.4.2"
        className="mb-[18px]"
        hint="Image tag lookup is not configured — type the tag as pushed to ghcr.io."
      />
    );
  }

  const options = versions.items.map((version) => ({
    value: version.tag,
    label: version.tag,
    sub: version.digest,
  }));

  return (
    <PickerField
      name="version"
      label="Version"
      options={options}
      filterPlaceholder="Filter tags"
      emptyMessage={
        !service
          ? "Choose a microservice first."
          : versions.isLoading
            ? "Reading tags from ghcr.io…"
            : versions.isError
              ? (versions.error?.messages[0] ??
                "Could not read the image tags.")
              : `Nothing has been pushed to ghcr.io/${service.name} yet.`
      }
      hint={
        options.length > 0
          ? `${options.length} tag${options.length === 1 ? "" : "s"} on ghcr.io/${service?.name}`
          : undefined
      }
      // The tag and its digest arrive together, so pin the exact manifest.
      onSelect={(tag) => {
        const picked = versions.items.find((version) => version.tag === tag);
        if (picked) void setFieldValue("digest", picked.digest);
      }}
      maxHeightClassName="max-h-[152px]"
      monoLabel
    />
  );
}
