"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataGrid } from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import type { Environment } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { ENVIRONMENTS, environmentColor } from "@/lib/design/environment";
import { guessServiceName } from "@/lib/format";
import { useAllPods } from "@/lib/hooks/use-all-pods";
import { PodLogDialog } from "@/features/microservices/pod-log-dialog";
import type { PodFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";
import { PodRows, PodRowsHeader } from "./pod-rows";

/** Case-insensitive substring match over the pods already loaded. */
function searchPods<T extends { name: string }>(
  pods: readonly T[],
  query: string,
): readonly T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return pods;
  return pods.filter((pod) => pod.name.toLowerCase().includes(needle));
}

/**
 * Every pod in one namespace, cluster-wide — no service scoping. Namespace
 * and the text filter both live in the URL (see `lib/search-params.ts`),
 * consistent with every other list page; the text filter itself only
 * narrows what's already loaded, it never triggers a new request.
 */
export function PodsView({ filters }: { filters: PodFilters }) {
  const navigate = useFilterNavigation("/pods", filters);
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );
  const [logTarget, setLogTarget] = useState<{
    podName: string;
    containerName: string;
  } | null>(null);

  const namespace: Environment = filters.namespace;
  const pods = useAllPods(namespace);
  const rows = searchPods(pods.items, search);

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter loaded pods by name"
          aria-label="Search pods"
          containerClassName="min-w-[240px] flex-1"
        />
        <div className="flex gap-[6px]">
          {ENVIRONMENTS.map((env) => (
            <button
              key={env}
              type="button"
              onClick={() => navigate({ namespace: env })}
              className={cn(
                "rounded-[var(--radius-chip)] px-[10px] py-1 text-[11.5px] font-semibold transition-colors",
                namespace === env
                  ? "text-white"
                  : "text-ink-5 hover:text-ink-2",
              )}
              style={
                namespace === env
                  ? { background: environmentColor(env) }
                  : undefined
              }
            >
              {env}
            </button>
          ))}
        </div>
      </div>

      {pods.isLoading ? (
        <ListSkeleton rows={8} />
      ) : pods.isError && pods.error ? (
        <ErrorState
          status={pods.error.statusCode}
          messages={pods.error.messages}
          path={pods.error.path}
          onRetry={pods.refetch}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No pods found"
          body={
            search
              ? `No loaded pods match "${search}".`
              : `No pods found in ${namespace}.`
          }
        />
      ) : (
        <>
          <DataGrid>
            <PodRowsHeader />
            <PodRows
              pods={rows}
              onViewLogs={(pod) =>
                setLogTarget({
                  podName: pod.name,
                  containerName: guessServiceName(pod.name),
                })
              }
            />
          </DataGrid>

          {pods.hasMore ? (
            <div className="mt-4 flex justify-center">
              <Button
                variant="ghost"
                loading={pods.isLoadingMore}
                onClick={pods.loadMore}
              >
                Load more
              </Button>
            </div>
          ) : null}
        </>
      )}

      {logTarget ? (
        <PodLogDialog
          namespace={namespace}
          podName={logTarget.podName}
          defaultContainerName={logTarget.containerName}
          onOpenChange={(open) => {
            if (!open) setLogTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}
