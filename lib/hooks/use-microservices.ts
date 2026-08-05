"use client";

import { useCallback, useEffect } from "react";
import type {
  Microservice,
  MicroserviceListQuery,
  Paginated,
} from "@/lib/api/types";
import {
  microserviceDetailChannel,
  microserviceListChannel,
  microserviceListKey,
  useMicroserviceStore,
} from "@/lib/store/microservice.store";
import { idleOf } from "@/lib/store/entry";
import { EMPTY_LIST, type Async, type AsyncList } from "./types";

/** Big enough to hold the whole collection, so lookups need no pagination. */
export const MICROSERVICE_LOOKUP_QUERY: MicroserviceListQuery = {
  limit: 200,
  sort: "name",
};

/** A page of microservices. Pass `null` to skip. */
export function useMicroservices(
  query: MicroserviceListQuery | null,
): AsyncList<Microservice> {
  const key = query === null ? null : microserviceListKey(query);

  useEffect(() => {
    if (key === null) return;
    return microserviceListChannel.subscribe(key);
  }, [key]);

  const entry = useMicroserviceStore((state) =>
    key === null
      ? idleOf<Paginated<Microservice>>()
      : (state.lists[key] ?? idleOf<Paginated<Microservice>>()),
  );

  const refetch = useCallback(() => {
    if (key !== null) void microserviceListChannel.refetch(key);
  }, [key]);

  return {
    data: entry.data,
    error: entry.error,
    isLoading: entry.data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    updatedAt: entry.updatedAt,
    refetch,
    items: entry.data?.data ?? (EMPTY_LIST as readonly Microservice[]),
    meta: entry.data?.meta,
  };
}

/** One microservice by id. Pass `null` to skip. */
export function useMicroservice(id: string | null): Async<Microservice> {
  useEffect(() => {
    if (id === null) return;
    return microserviceDetailChannel.subscribe(id);
  }, [id]);

  const entry = useMicroserviceStore((state) =>
    id === null
      ? idleOf<Microservice>()
      : (state.details[id] ?? idleOf<Microservice>()),
  );

  const refetch = useCallback(() => {
    if (id !== null) void microserviceDetailChannel.refetch(id);
  }, [id]);

  return {
    data: entry.data,
    error: entry.error,
    isLoading: entry.data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    updatedAt: entry.updatedAt,
    refetch,
  };
}
