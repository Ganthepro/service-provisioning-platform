/**
 * Cache keys are the canonical JSON serialisation of a query, with empty
 * values dropped and keys sorted. Two properties matter:
 *
 * - **Reversible** — the channel's fetcher parses the key back into the query,
 *   so a hook can depend on one string instead of an object it would have to
 *   memoise.
 * - **Stable** — `{ page: 1, status: "" }` and `{ status: undefined, page: 1 }`
 *   produce the same key, so they share one request.
 */
export function queryKey(query: object): string {
  const clean: Record<string, string | number> = {};
  const source = query as Record<string, unknown>;
  for (const name of Object.keys(source).sort()) {
    const value = source[name];
    if (value === undefined || value === null || value === "") continue;
    clean[name] = value as string | number;
  }
  return JSON.stringify(clean);
}

export function parseQueryKey<T>(key: string): T {
  return JSON.parse(key) as T;
}
