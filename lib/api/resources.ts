import { apiFetch } from "./client";
import type {
  CreateMicroserviceDto,
  CreateTemplateDto,
  CreateUserDto,
  JobQuery,
  JobResponseDto,
  MicroserviceQuery,
  MicroserviceResponseDto,
  Paginated,
  TemplateQuery,
  TemplateResponseDto,
  TriggerBuildDto,
  TriggerDeployDto,
  TriggerDestroyDto,
  TriggerInitializeDto,
  UpdateMicroserviceDto,
  UpdateTemplateDto,
  UpdateUserDto,
  UserQuery,
  UserResponseDto,
} from "./types";

type QueryRecord = Record<string, string | number | boolean | undefined | null>;

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export const usersApi = {
  list: (query: UserQuery = {}) =>
    apiFetch<Paginated<UserResponseDto>>("/users", {
      query: query as QueryRecord,
    }),
  get: (id: string) => apiFetch<UserResponseDto>(`/users/${id}`),
  create: (dto: CreateUserDto) =>
    apiFetch<UserResponseDto>("/users", { method: "POST", body: dto }),
  update: (id: string, dto: UpdateUserDto) =>
    apiFetch<UserResponseDto>(`/users/${id}`, { method: "PATCH", body: dto }),
  remove: (id: string) =>
    apiFetch<void>(`/users/${id}`, { method: "DELETE" }),
};

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export const templatesApi = {
  list: (query: TemplateQuery = {}) =>
    apiFetch<Paginated<TemplateResponseDto>>("/templates", {
      query: query as QueryRecord,
    }),
  get: (id: string) => apiFetch<TemplateResponseDto>(`/templates/${id}`),
  create: (dto: CreateTemplateDto) =>
    apiFetch<TemplateResponseDto>("/templates", { method: "POST", body: dto }),
  update: (id: string, dto: UpdateTemplateDto) =>
    apiFetch<TemplateResponseDto>(`/templates/${id}`, {
      method: "PATCH",
      body: dto,
    }),
  remove: (id: string) =>
    apiFetch<void>(`/templates/${id}`, { method: "DELETE" }),
};

/* ------------------------------------------------------------------ */
/* Microservices                                                       */
/* ------------------------------------------------------------------ */

export const microservicesApi = {
  list: (query: MicroserviceQuery = {}) =>
    apiFetch<Paginated<MicroserviceResponseDto>>("/microservices", {
      query: query as QueryRecord,
    }),
  get: (id: string) =>
    apiFetch<MicroserviceResponseDto>(`/microservices/${id}`),
  create: (dto: CreateMicroserviceDto) =>
    apiFetch<MicroserviceResponseDto>("/microservices", {
      method: "POST",
      body: dto,
    }),
  /**
   * Keyed by **name**, not id — the one route in the API that is. Kept
   * explicit in the method name so callers cannot pass the wrong value.
   */
  updateByName: (name: string, dto: UpdateMicroserviceDto) =>
    apiFetch<MicroserviceResponseDto>(
      `/microservices/${encodeURIComponent(name)}`,
      { method: "PATCH", body: dto },
    ),
  /**
   * Deletes the DB record only and runs no destroy pipeline. The console uses
   * `jobsApi.triggerDestroy` instead; this exists for completeness.
   */
  removeRecord: (id: string) =>
    apiFetch<void>(`/microservices/${id}`, { method: "DELETE" }),
};

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

export const jobsApi = {
  list: (query: JobQuery = {}) =>
    apiFetch<Paginated<JobResponseDto>>("/jobs", {
      query: query as QueryRecord,
    }),
  get: (id: string) => apiFetch<JobResponseDto>(`/jobs/${id}`),
  /** Removes the audit record only; the Jenkins build history is untouched. */
  remove: (id: string) => apiFetch<void>(`/jobs/${id}`, { method: "DELETE" }),

  triggerBuild: (dto: TriggerBuildDto) =>
    apiFetch<JobResponseDto>("/jobs/build", { method: "POST", body: dto }),
  triggerDeploy: (dto: TriggerDeployDto) =>
    apiFetch<JobResponseDto>("/jobs/deploy", { method: "POST", body: dto }),
  triggerInitialize: (dto: TriggerInitializeDto) =>
    apiFetch<JobResponseDto>("/jobs/initialize", { method: "POST", body: dto }),
  triggerDestroy: (dto: TriggerDestroyDto) =>
    apiFetch<JobResponseDto>("/jobs/destroy", { method: "POST", body: dto }),
};
