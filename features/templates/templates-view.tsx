"use client";

import { Button } from "@/components/ui/button";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
} from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { openModal } from "@/lib/store/ui.store";
import { useTemplates } from "@/lib/hooks/use-templates";
import { searchTemplates, TEMPLATE_PAGE_SIZE } from "./query";
import { templatesApi } from "@/lib/api/resources";
import { invalidateTemplates } from "@/lib/store/template.store";
import type { TemplateFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";

const COLUMNS = "minmax(170px,1fr) minmax(240px,1.7fr) 116px";
const MIN_WIDTH = 550;

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
const TEMPLATE_COLUMN_LABELS = ["Name", "Repository URL", ""] as const;

export function TemplatesView({
  filters,
}: {
  filters: TemplateFilters;
}) {
  const open = openModal;
  const navigate = useFilterNavigation("/templates", filters);
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const query = useTemplates({
    page: filters.page,
    limit: TEMPLATE_PAGE_SIZE,
    sort: "name",
  });
  const page = query.data;
  const rows = searchTemplates(query.items, search);

  return (
    <div className="animate-[var(--animate-rise)]">
      <div className="mb-4 flex flex-wrap items-center gap-[10px]">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name or repository"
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

      {query.isLoading ? (
        <ListSkeleton rows={4} />
      ) : query.isError ? (
        <ErrorState
          status={query.error?.statusCode ?? "502 Bad Gateway"}
          messages={
            query.error?.messages ?? ["Could not reach the provisioning API."]
          }
          path={query.error?.path ?? "GET /api/templates"}
          onRetry={query.refetch}
        />
      ) : rows.length === 0 ? (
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
              labels={[...TEMPLATE_COLUMN_LABELS]}
            />
            {rows.map((template) => (
              <DataGridRow
                key={template._id}
                columns={COLUMNS}
                minWidth={MIN_WIDTH}
                className="py-[14px]"
                cells={[
                  {
                    label: TEMPLATE_COLUMN_LABELS[0],
                    primary: true,
                    content: (
                      <div className="min-w-0">
                        <div className="font-display overflow-hidden text-[15px] font-semibold text-ellipsis whitespace-nowrap">
                          {template.name}
                        </div>
                        <div className="font-mono text-ink-7 mt-[2px] text-[10.5px]">
                          {template._id}
                        </div>
                      </div>
                    ),
                  },
                  {
                    label: TEMPLATE_COLUMN_LABELS[1],
                    content: (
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
                    ),
                  },
                  {
                    label: TEMPLATE_COLUMN_LABELS[2],
                    content: (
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
                              onDone: invalidateTemplates,
                            })
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    ),
                  },
                ]}
              />
            ))}
          </DataGrid>

          <Pagination
            meta={page.meta}
            rowCount={rows.length}
            onPageChange={(next) => navigate({ page: next })}
          />
        </>
      ) : null}
    </div>
  );
}
