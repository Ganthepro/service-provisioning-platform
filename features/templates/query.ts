import type { Template } from "@/lib/api/types";

/** Sized to hold the whole collection so client-side search sees everything. */
export const TEMPLATE_PAGE_SIZE = 100;

/**
 * Substring search over the fetched page. The server's `?query=` returns 0
 * rows, and `?name=` is exact-match — neither can back a search field.
 */
export function searchTemplates(
  templates: readonly Template[],
  query: string,
): readonly Template[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return templates;
  return templates.filter(
    (template) =>
      template.name.toLowerCase().includes(needle) ||
      template.repositoryUrl.toLowerCase().includes(needle),
  );
}
