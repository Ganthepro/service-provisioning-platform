"use client";

import { useCallback, useEffect } from "react";
import type { Paginated, Template, TemplateListQuery } from "@/lib/api/types";
import { idleOf } from "@/lib/store/entry";
import {
  templateListChannel,
  templateListKey,
  useTemplateStore,
} from "@/lib/store/template.store";
import { EMPTY_LIST, type AsyncList } from "./types";

/** Big enough to hold the whole collection, so lookups need no pagination. */
export const TEMPLATE_LOOKUP_QUERY: TemplateListQuery = {
  limit: 200,
  sort: "name",
};

/** A page of templates. Pass `null` to skip. */
export function useTemplates(
  query: TemplateListQuery | null,
): AsyncList<Template> {
  const key = query === null ? null : templateListKey(query);

  useEffect(() => {
    if (key === null) return;
    return templateListChannel.subscribe(key);
  }, [key]);

  const entry = useTemplateStore((state) =>
    key === null
      ? idleOf<Paginated<Template>>()
      : (state.lists[key] ?? idleOf<Paginated<Template>>()),
  );

  const refetch = useCallback(() => {
    if (key !== null) void templateListChannel.refetch(key);
  }, [key]);

  return {
    data: entry.data,
    error: entry.error,
    isLoading: entry.data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    updatedAt: entry.updatedAt,
    refetch,
    items: entry.data?.data ?? (EMPTY_LIST as readonly Template[]),
    meta: entry.data?.meta,
  };
}
