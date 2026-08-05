import * as Yup from "yup";

/**
 * Client-side validation, worded exactly like the server's class-validator
 * messages so the two are indistinguishable to the operator.
 *
 * The strings below were taken from real 400 responses — e.g. posting `{}` to
 * `/api/jobs/build` returns "microserviceId should not be empty",
 * "microserviceId must be a mongodb id", "version must be a string", …
 */

export const OBJECT_ID = /^[a-f\d]{24}$/i;

/** Lowercase, hyphen-separated; what `serviceName` becomes on every job. */
export const SERVICE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const objectId = (field: string) =>
  Yup.string()
    .trim()
    .required(`${field} should not be empty`)
    .matches(OBJECT_ID, `${field} must be a mongodb id`);

const required = (field: string) =>
  Yup.string().trim().required(`${field} should not be empty`);

/* ------------------------------------------------------------------ */
/* Job triggers                                                        */
/* ------------------------------------------------------------------ */

export const buildJobSchema = Yup.object({
  microserviceId: objectId("microserviceId"),
  version: required("version"),
  branch: required("branch"),
});
export type BuildJobValues = Yup.InferType<typeof buildJobSchema>;

export const deployJobSchema = Yup.object({
  service: objectId("service"),
  deployedBy: objectId("deployedBy"),
  targetEnv: Yup.string()
    .oneOf(
      ["dev", "staging", "prod"],
      "targetEnv must be one of the following values: dev, staging, prod",
    )
    .required("targetEnv should not be empty"),
  version: required("version"),
  digest: required("digest"),
});
export type DeployJobValues = Yup.InferType<typeof deployJobSchema>;

/**
 * Only the id is schema-validated.
 *
 * The confirmation field has to compare against the *selected* service's name,
 * which the schema cannot see — Formik does not thread a validation context
 * through `validationSchema`. That rule lives in `confirmMatchesServiceName`
 * below and is passed as Formik's `validate`, which merges with the schema's
 * errors rather than replacing them.
 */
export const destroyJobSchema = Yup.object({
  microserviceId: objectId("microserviceId"),
});

export interface DestroyJobValues {
  microserviceId: string;
  confirm: string;
}

export const CONFIRM_NAME_MESSAGE =
  "Type the microservice name exactly to confirm.";

export function confirmMatchesServiceName(
  values: DestroyJobValues,
  expectedName: string | undefined,
): Partial<Record<keyof DestroyJobValues, string>> {
  // Nothing picked yet: the schema's own error on `microserviceId` is the
  // useful message, so stay quiet here.
  if (!expectedName) return {};
  return values.confirm === expectedName
    ? {}
    : { confirm: CONFIRM_NAME_MESSAGE };
}

export const initializeJobSchema = Yup.object({
  serviceName: Yup.string()
    .trim()
    .required("serviceName should not be empty")
    .matches(SERVICE_NAME, "serviceName must be lowercase and hyphenated"),
  templateId: objectId("templateId"),
  createdBy: objectId("createdBy"),
});
export type InitializeJobValues = Yup.InferType<typeof initializeJobSchema>;

/* ------------------------------------------------------------------ */
/* Resources                                                           */
/* ------------------------------------------------------------------ */

const httpUrl = (field: string) =>
  Yup.string()
    .trim()
    .required(`${field} should not be empty`)
    .matches(/^https?:\/\/\S+$/i, `${field} must be a URL address`);

export const templateSchema = Yup.object({
  name: required("name"),
  repositoryUrl: httpUrl("repositoryUrl"),
});
export type TemplateValues = Yup.InferType<typeof templateSchema>;

/** The update DTO requires both URLs together, so both are required here. */
export const microserviceReposSchema = Yup.object({
  sourceRepoUrl: httpUrl("sourceRepoUrl"),
  configRepoUrl: httpUrl("configRepoUrl"),
});
export type MicroserviceReposValues = Yup.InferType<
  typeof microserviceReposSchema
>;

const PASSWORD_MESSAGE =
  "password must be at least 8 characters and contain an uppercase letter, a lowercase letter, a number and a symbol";

const strongPassword = Yup.string()
  .min(8, PASSWORD_MESSAGE)
  .matches(/[a-z]/, PASSWORD_MESSAGE)
  .matches(/[A-Z]/, PASSWORD_MESSAGE)
  .matches(/[0-9]/, PASSWORD_MESSAGE)
  .matches(/[^A-Za-z0-9]/, PASSWORD_MESSAGE);

export const createUserSchema = Yup.object({
  firstname: required("firstname"),
  lastname: required("lastname"),
  email: Yup.string()
    .trim()
    .required("email should not be empty")
    .email("email must be an email"),
  password: strongPassword.required("password should not be empty"),
});
export type CreateUserValues = Yup.InferType<typeof createUserSchema>;

/** On edit an empty password means "keep the current one". */
export const updateUserSchema = createUserSchema.shape({
  password: strongPassword.optional(),
});
export type UpdateUserValues = Yup.InferType<typeof updateUserSchema>;
