import type { Environment, JobStatus, JobType, Role } from "@/lib/api/types";
import { JOB_TYPES } from "@/lib/design/job-type";
import { JOB_STATUSES } from "@/lib/design/status";

/**
 * List state lives in the URL, so every view is linkable, refreshable and
 * back-button-correct. Server Components read it from their `searchParams`
 * prop; client filter bars only ever *write* it (via `router.replace`), which
 * keeps `useSearchParams` — and its Suspense requirement — out of the tree.
 */

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** The dev-only preview of the states every list has to handle. */
export type ListState = "loaded" | "loading" | "empty" | "error";
const LIST_STATES: ListState[] = ["loaded", "loading", "empty", "error"];

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function oneOf<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
): T | undefined {
  const raw = first(value);
  return (allowed as readonly string[]).includes(raw) ? (raw as T) : undefined;
}

function pageNumber(value: string | string[] | undefined): number {
  const n = Number(first(value));
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export function listState(params: RawSearchParams): ListState {
  return oneOf(params.state, LIST_STATES) ?? "loaded";
}

/* ------------------------------------------------------------------ */
/* Per-screen parsers                                                  */
/* ------------------------------------------------------------------ */

export interface MicroserviceFilters {
  query: string;
  template: string;
  sort: string;
  page: number;
}

export function microserviceFilters(
  params: RawSearchParams,
): MicroserviceFilters {
  return {
    query: first(params.query),
    template: first(params.template),
    sort: first(params.sort) || "-createdAt",
    page: pageNumber(params.page),
  };
}

export interface JobFilters {
  query: string;
  type: JobType | "";
  status: JobStatus | "";
  service: string;
  targetEnv: Environment | "";
  sort: string;
  page: number;
}

export function jobFilters(params: RawSearchParams): JobFilters {
  return {
    query: first(params.query),
    type: oneOf(params.type, JOB_TYPES) ?? "",
    status: oneOf(params.status, JOB_STATUSES) ?? "",
    service: first(params.service),
    targetEnv:
      oneOf<Environment>(params.targetEnv, ["dev", "staging", "prod"]) ?? "",
    sort: first(params.sort) || "-createdAt",
    page: pageNumber(params.page),
  };
}

export interface TemplateFilters {
  query: string;
  page: number;
}

export function templateFilters(params: RawSearchParams): TemplateFilters {
  return { query: first(params.query), page: pageNumber(params.page) };
}

export interface UserFilters {
  query: string;
  role: Role | "";
  page: number;
}

export function userFilters(params: RawSearchParams): UserFilters {
  return {
    query: first(params.query),
    role: oneOf<Role>(params.role, ["admin", "user"]) ?? "",
    page: pageNumber(params.page),
  };
}

/* ------------------------------------------------------------------ */
/* Writing                                                             */
/* ------------------------------------------------------------------ */

export type ParamPatch = Record<string, string | number | undefined | null>;

/**
 * Apply a patch to a query string, dropping empties and resetting to page 1
 * whenever any filter other than `page` itself changes.
 */
export function patchSearchParams(
  current: string | URLSearchParams,
  patch: ParamPatch,
): string {
  const next = new URLSearchParams(current);

  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === null || value === "") {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
  }

  if (!("page" in patch)) next.delete("page");
  else if (next.get("page") === "1") next.delete("page");

  return next.toString();
}
