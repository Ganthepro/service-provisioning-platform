import type { ApiErrorBody, Paginated } from "@/lib/api/types";

/**
 * Reproduces the API's list semantics: free-text `query`, arbitrary equality
 * filters, a Mongo-style `sort` string, and `page`/`limit` — collapsed into
 * the documented `{ data, meta }` envelope.
 */

export interface ListOptions {
  /**
   * Fields the free-text `query` param searches, lowercased on both sides.
   * Plain strings rather than `keyof T`: job DTOs are a discriminated union,
   * so per-type fields like `version` are not keys of the union itself.
   */
  searchFields?: readonly string[];
  defaultSort?: string;
}

const DEFAULT_LIMIT = 10;

function toComparable(value: unknown): string | number {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return value;
  return String(value);
}

/** Read an arbitrary field off a DTO without widening the DTO's own type. */
function field(row: unknown, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

export function applyList<T>(
  rows: readonly T[],
  params: URLSearchParams,
  options: ListOptions = {},
): Paginated<T> {
  const { searchFields = [], defaultSort = "-createdAt" } = options;

  let out = [...rows];

  // Free-text search across the declared fields.
  const query = params.get("query")?.trim().toLowerCase();
  if (query && searchFields.length > 0) {
    out = out.filter((row) =>
      searchFields.some((name) =>
        String(field(row, String(name)) ?? "")
          .toLowerCase()
          .includes(query),
      ),
    );
  }

  // Every remaining param is a direct equality filter, ANDed together.
  const reserved = new Set(["query", "page", "limit", "sort"]);
  for (const [key, value] of params.entries()) {
    if (reserved.has(key) || value === "") continue;
    out = out.filter((row) => String(field(row, key) ?? "") === value);
  }

  // Mongo-style sort string: a leading "-" means descending.
  const sort = params.get("sort") || defaultSort;
  const descending = sort.startsWith("-");
  const key = descending ? sort.slice(1) : sort;
  out.sort((a, b) => {
    if (key === "createdAt") {
      return (
        new Date(String(field(a, key) ?? 0)).getTime() -
        new Date(String(field(b, key) ?? 0)).getTime()
      );
    }
    const left = toComparable(field(a, key));
    const right = toComparable(field(b, key));
    if (typeof left === "number" && typeof right === "number") {
      return left - right;
    }
    return String(left).localeCompare(String(right));
  });
  if (descending) out.reverse();

  const total = out.length;
  const limit = Math.max(1, Number(params.get("limit")) || DEFAULT_LIMIT);
  const lastPage = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(
    Math.max(1, Number(params.get("page")) || 1),
    lastPage,
  );

  return {
    data: out.slice((currentPage - 1) * limit, currentPage * limit),
    meta: {
      total,
      pageSize: limit,
      currentPage,
      nextPage: currentPage < lastPage ? currentPage + 1 : null,
      prevPage: currentPage > 1 ? currentPage - 1 : null,
      lastPage,
    },
  };
}

/** Build the API's error envelope. */
export function errorResponse(
  statusCode: number,
  message: string | string[],
  path: string,
): Response {
  const body: ApiErrorBody = {
    statusCode,
    message,
    path,
    timestamp: new Date().toISOString(),
  };
  return Response.json(body, { status: statusCode });
}
