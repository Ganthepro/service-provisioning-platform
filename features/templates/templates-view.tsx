"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
} from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useTriggerModal } from "@/features/triggers/trigger-modal-provider";
import { DEFAULT_PAGE_SIZE, queryKeys, templateListOptions } from "@/lib/api/queries";
import { templatesApi } from "@/lib/api/resources";
import type { SerializedApiError } from "@/lib/api/server";
import type { Paginated, TemplateResponseDto } from "@/lib/api/types";
import type { ListState, TemplateFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";

const COLUMNS = "minmax(170px,1fr) minmax(240px,1.7fr) 116px";
const MIN_WIDTH = 550;

export function TemplatesView({
  filters,
  listState,
  initialData,
  initialError,
}: {
  filters: TemplateFilters;
  listState: ListState;
  initialData?: Paginated<TemplateResponseDto>;
  initialError?: SerializedApiError;
}) {
  const queryClient = useQueryClient();
  const { open } = useTriggerModal();
  const navigate = useFilterNavigation("/templates", filters, {
    state: listState === "loaded" ? undefined : listState,
  });
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const query = useQuery({
    ...templateListOptions({
      query: filters.query || undefined,
      page: filters.page,
      limit: DEFAULT_PAGE_SIZE,
      sort: "name",
    }),
    initialData,
  });
  const page = query.data;

  const showLoading = listState === "loading" || (query.isPending && !page);
  const showError =
    listState === "error" || Boolean(query.error) || Boolean(initialError && !page);
  const showEmpty = listState === "empty" || page?.data.length === 0;

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="mb-4 flex flex-wrap items-center gap-[10px]">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search templates by name"
          aria-label="Search templates"
          containerClassName="min-w-[240px] flex-1"
        />
        <Button
          variant="primary"
          size="lg"
          className="py-[10px] text-[13px]"
          onClick={() => open({ kind: "template" })}
        >
          New template
        </Button>
      </div>

      {showLoading ? (
        <ListSkeleton rows={4} />
      ) : showError ? (
        <ErrorState
          status={initialError?.status ?? "502 Bad Gateway"}
          messages={
            initialError?.messages ?? [
              "Could not reach the provisioning API.",
              "connect ECONNREFUSED — check API_BASE_URL for this environment.",
            ]
          }
          path={initialError?.path ?? "GET /api/templates"}
          onRetry={() => void query.refetch()}
        />
      ) : showEmpty ? (
        <EmptyState
          title="No templates yet"
          body="Templates are the repositories microservices are scaffolded from. Create the first one to enable initialization."
        />
      ) : page ? (
        <>
          <DataGrid>
            <DataGridHeader
              columns={COLUMNS}
              minWidth={MIN_WIDTH}
              labels={["Name", "Repository URL", ""]}
            />
            {page.data.map((template) => (
              <DataGridRow
                key={template._id}
                columns={COLUMNS}
                minWidth={MIN_WIDTH}
                className="py-[14px]"
              >
                <div className="font-display overflow-hidden text-[15px] font-semibold text-ellipsis whitespace-nowrap">
                  {template.name}
                </div>
                <div className="min-w-0">
                  <a
                    href={template.repositoryUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-mono text-accent-soft hover:text-accent-soft-hover block overflow-hidden text-xs text-ellipsis whitespace-nowrap"
                  >
                    {template.repositoryUrl}
                  </a>
                </div>
                <div className="flex justify-end gap-3">
                  <Button
                    variant="link"
                    onClick={() => open({ kind: "template", template })}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="link"
                    className="text-danger-soft hover:text-danger-softer"
                    onClick={() =>
                      open({
                        kind: "confirm",
                        title: "Delete template",
                        description:
                          "Microservices already scaffolded from it are unaffected.",
                        body: `Delete ${template.name}? New services can no longer be initialized from it.`,
                        endpoint: `DELETE /api/templates/${template._id}`,
                        doneMessage: "Template deleted",
                        action: () => templatesApi.remove(template._id),
                        onDone: () =>
                          void queryClient.invalidateQueries({
                            queryKey: queryKeys.templates,
                          }),
                      })
                    }
                  >
                    Delete
                  </Button>
                </div>
              </DataGridRow>
            ))}
          </DataGrid>

          <Pagination
            meta={page.meta}
            rowCount={page.data.length}
            onPageChange={(next) => navigate({ page: next })}
          />
        </>
      ) : null}
    </div>
  );
}
