/**
 * The provisioning API contract.
 *
 * Transcribed from `uploads/frontend-build-prompt.md` in the Claude Design
 * project. Ids are Mongo ObjectId strings (24 hex chars) everywhere.
 */

export type Role = "admin" | "user";
export type JobStatus = "pending" | "running" | "success" | "failure";
export type Environment = "dev" | "prod" | "staging";
export type JobType = "deploy" | "build" | "initialize" | "destroy";

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export interface PageMeta {
  total: number;
  pageSize: number;
  currentPage: number;
  nextPage: number | null;
  prevPage: number | null;
  lastPage: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

/** Query params every list endpoint accepts. */
export interface PaginationQuery {
  /** Free-text search, lowercased server-side. */
  query?: string;
  page?: number;
  limit?: number;
  /** Mongo-style sort string, e.g. `name` or `-createdAt`. */
  sort?: string;
}

/** The error envelope every failing request returns. */
export interface ApiErrorBody {
  statusCode: number;
  /** A string, or an array when several fields fail validation at once. */
  message: string | string[];
  path: string;
  timestamp: string;
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export interface UserResponseDto {
  _id: string;
  email: string;
  firstname: string;
  lastname: string;
  /** Present on fixtures and used for the role filter; never a password. */
  role?: Role;
}

export interface CreateUserDto {
  email: string;
  password: string;
  firstname: string;
  lastname: string;
}

export type UpdateUserDto = Partial<CreateUserDto>;

export interface UserQuery extends PaginationQuery {
  role?: Role;
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export interface TemplateResponseDto {
  _id: string;
  name: string;
  repositoryUrl: string;
}

export interface CreateTemplateDto {
  name: string;
  repositoryUrl: string;
}

export type UpdateTemplateDto = Partial<CreateTemplateDto>;

export interface TemplateQuery extends PaginationQuery {
  name?: string;
}

/* ------------------------------------------------------------------ */
/* Microservices                                                       */
/* ------------------------------------------------------------------ */

export interface MicroserviceResponseDto {
  _id: string;
  name: string;
  /** User id — the API does not populate it. */
  createdBy: string;
  /** Job id of the most recent successful deploy, if any. */
  lastDeploy?: string | null;
  /** Already resolved to a name by the API — not an id. */
  template: string;
  /** Template id. Not in the documented DTO but present on fixtures. */
  templateId?: string;
  sourceRepoUrl?: string | null;
  configRepoUrl?: string | null;
  createdAt?: string;
}

export interface CreateMicroserviceDto {
  name: string;
  /** User id. */
  createdBy: string;
  /** Template id. */
  template: string;
}

/** The update route takes both URLs together, and is keyed by name. */
export interface UpdateMicroserviceDto {
  sourceRepoUrl: string;
  configRepoUrl: string;
}

export interface MicroserviceQuery extends PaginationQuery {
  name?: string;
  createdBy?: string;
  template?: string;
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

/** Fields present on every job regardless of type. */
export interface JobBase {
  _id: string;
  status: JobStatus;
  serviceName: string;
  buildNumber?: number | null;
  createdAt: string;
  /** Link straight to the Jenkins build. Only usable once buildNumber lands. */
  jobUrl?: string;
}

export interface DeployJobDto extends JobBase {
  type: "deploy";
  /** Microservice id. */
  service: string | null;
  /** User id. */
  triggeredBy?: string | null;
  targetEnv: Environment;
  version: string;
  digest: string;
}

export interface BuildJobDto extends JobBase {
  type: "build";
  service: string | null;
  triggeredBy?: string | null;
  version: string;
  branch: string;
}

export interface InitializeJobDto extends JobBase {
  type: "initialize";
  service: string | null;
  triggeredBy?: string | null;
  /** Template id. */
  template: string;
}

export interface DestroyJobDto extends JobBase {
  type: "destroy";
  /** Destroy jobs keep no microservice reference. */
  service: null;
  triggeredBy?: string | null;
}

/** Discriminated on `type`, so per-type fields narrow correctly. */
export type JobResponseDto =
  | DeployJobDto
  | BuildJobDto
  | InitializeJobDto
  | DestroyJobDto;

export interface JobQuery extends PaginationQuery {
  type?: JobType;
  targetEnv?: Environment;
  status?: JobStatus;
  serviceName?: string;
  /** Microservice id. */
  service?: string;
  /** User id. */
  triggeredBy?: string;
  version?: string;
  buildNumber?: number;
}

/* Trigger payloads — one per job type. */

export interface TriggerDeployDto {
  targetEnv: Environment;
  /** User id. */
  deployedBy: string;
  /** Microservice id. */
  service: string;
  version: string;
  digest: string;
}

export interface TriggerBuildDto {
  microserviceId: string;
  version: string;
  branch: string;
}

export interface TriggerInitializeDto {
  serviceName: string;
  templateId: string;
  /** User id. */
  createdBy: string;
}

export interface TriggerDestroyDto {
  microserviceId: string;
}
