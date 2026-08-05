import type { components } from "./schema";
import type {
  CreateBuildJobRequest,
  CreateDeployJobRequest,
  CreateDestroyJobRequest,
  CreateInitializeJobRequest,
  CreateMicroserviceRequest,
  CreateTemplateRequest,
  CreateUserRequest,
  ErrorResponse,
  JobSummary,
  Microservice,
  PageMeta,
  Template,
  UpdateMicroserviceRequest,
  User,
} from "./types";

/**
 * Compile-time contract test. No runtime output — `tsc --noEmit` is the test.
 *
 * The interfaces in `types.ts` are hand-written so they can carry better names,
 * narrower unions and the corrections in `docs/api-notes.md`. The risk with
 * hand-written types is silent drift, and this codebase has already been bitten
 * by exactly that: `JobResponseDto` was declared as a four-way union of
 * per-type fields the GET endpoints have never returned, so the UI rendered
 * `undefined` in three columns and TypeScript was happy about it.
 *
 * Every assertion below fails the build the day the published spec changes —
 * which is what makes adding `role` back to users, or starting to return
 * `triggeredBy` on `GET /api/jobs`, something you find out about immediately.
 *
 * Regenerate the right-hand side with `pnpm gen:api`.
 */

type Schemas = components["schemas"];

/** True only when A and B are mutually assignable. */
type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Assert<T extends true> = T;

/* Responses ---------------------------------------------------------- */

export type _User = Assert<Exact<User, Schemas["UserResponseDto"]>>;
export type _Template = Assert<Exact<Template, Schemas["TemplateResponseDto"]>>;
export type _Microservice = Assert<
  Exact<Microservice, Schemas["MicroserviceResponseDto"]>
>;
export type _JobSummary = Assert<Exact<JobSummary, Schemas["JobResponseDto"]>>;
export type _PageMeta = Assert<Exact<PageMeta, Schemas["PaginationMetaDto"]>>;

/* Requests ----------------------------------------------------------- */

export type _CreateUser = Assert<
  Exact<CreateUserRequest, Schemas["CreateUserDto"]>
>;
export type _CreateTemplate = Assert<
  Exact<CreateTemplateRequest, Schemas["CreateTemplateDto"]>
>;
export type _CreateMicroservice = Assert<
  Exact<CreateMicroserviceRequest, Schemas["CreateMicroserviceDto"]>
>;
export type _UpdateMicroservice = Assert<
  Exact<UpdateMicroserviceRequest, Schemas["UpdateMicroserviceDto"]>
>;
export type _CreateBuildJob = Assert<
  Exact<CreateBuildJobRequest, Schemas["CreateBuildJobDto"]>
>;
export type _CreateDeployJob = Assert<
  Exact<CreateDeployJobRequest, Schemas["CreateDeployJobDto"]>
>;
export type _CreateInitializeJob = Assert<
  Exact<CreateInitializeJobRequest, Schemas["CreateInitializeJobDto"]>
>;
export type _CreateDestroyJob = Assert<
  Exact<CreateDestroyJobRequest, Schemas["CreateDestroyJobDto"]>
>;

/* Known spec bug ------------------------------------------------------ */

/**
 * `ErrorResponseDto.message` is declared `string`, but 400 responses return a
 * `string[]` — verified: posting `{}` to `/api/jobs/build` answers with six
 * strings. Our type is `string | string[]`, a superset, so this is asserted
 * one-way only: the spec must remain assignable to ours, not the reverse.
 */
export type _ErrorResponse = Assert<
  Schemas["ErrorResponseDto"] extends ErrorResponse ? true : false
>;
