"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
  Truncate,
} from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { useTriggerModal } from "@/features/triggers/trigger-modal-provider";
import { DEFAULT_PAGE_SIZE, queryKeys, userListOptions } from "@/lib/api/queries";
import { usersApi } from "@/lib/api/resources";
import type { SerializedApiError } from "@/lib/api/server";
import type { Paginated, Role, UserResponseDto } from "@/lib/api/types";
import { initials } from "@/lib/format";
import type { ListState, UserFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";

const COLUMNS = "minmax(170px,1.2fr) minmax(200px,1.5fr) 88px 116px";
const MIN_WIDTH = 610;

export function UsersView({
  filters,
  listState,
  initialData,
  initialError,
}: {
  filters: UserFilters;
  listState: ListState;
  initialData?: Paginated<UserResponseDto>;
  initialError?: SerializedApiError;
}) {
  const queryClient = useQueryClient();
  const { open } = useTriggerModal();
  const navigate = useFilterNavigation("/users", filters, {
    state: listState === "loaded" ? undefined : listState,
  });
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const query = useQuery({
    ...userListOptions({
      query: filters.query || undefined,
      role: filters.role || undefined,
      page: filters.page,
      limit: DEFAULT_PAGE_SIZE,
      sort: "firstname",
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
          placeholder="Search users by name or email"
          aria-label="Search users"
          containerClassName="min-w-[240px] flex-1"
        />
        <Select
          ariaLabel="Filter by role"
          value={filters.role}
          onValueChange={(role) => navigate({ role: role as Role | "" })}
          options={[
            { value: "", label: "All roles" },
            { value: "admin", label: "admin" },
            { value: "user", label: "user" },
          ]}
        />
        <Button
          variant="primary"
          size="lg"
          className="py-[10px] text-[13px]"
          onClick={() => open({ kind: "user" })}
        >
          New user
        </Button>
      </div>

      {showLoading ? (
        <ListSkeleton rows={5} />
      ) : showError ? (
        <ErrorState
          status={initialError?.status ?? "502 Bad Gateway"}
          messages={
            initialError?.messages ?? [
              "Could not reach the provisioning API.",
              "connect ECONNREFUSED — check API_BASE_URL for this environment.",
            ]
          }
          path={initialError?.path ?? "GET /api/users"}
          onRetry={() => void query.refetch()}
        />
      ) : showEmpty ? (
        <EmptyState />
      ) : page ? (
        <>
          <DataGrid>
            <DataGridHeader
              columns={COLUMNS}
              minWidth={MIN_WIDTH}
              labels={["Name", "Email", "Role", ""]}
            />
            {page.data.map((user) => {
              const isAdmin = user.role === "admin";
              return (
                <DataGridRow
                  key={user._id}
                  columns={COLUMNS}
                  minWidth={MIN_WIDTH}
                  className="py-[14px]"
                >
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span
                      aria-hidden
                      className="flex size-7 flex-none items-center justify-center rounded-full text-[11.5px] font-bold"
                      style={
                        isAdmin
                          ? {
                              background: "rgb(139 92 246 / 0.2)",
                              color: "var(--color-accent-soft)",
                            }
                          : {
                              background: "rgb(255 255 255 / 0.07)",
                              color: "var(--color-ink-2)",
                            }
                      }
                    >
                      {initials(user)}
                    </span>
                    <span className="overflow-hidden font-semibold text-ellipsis whitespace-nowrap">
                      {user.firstname} {user.lastname}
                    </span>
                  </div>

                  <Truncate className="text-ink-3 text-[12.5px]">
                    {user.email}
                  </Truncate>

                  <div>
                    <span
                      className="font-mono rounded-[var(--radius-chip)] px-[7px] py-[3px] text-[11px] font-semibold"
                      style={
                        isAdmin
                          ? {
                              color: "var(--color-accent-soft)",
                              background: "rgb(139 92 246 / 0.16)",
                            }
                          : {
                              color: "var(--color-ink-4)",
                              background: "rgb(255 255 255 / 0.06)",
                            }
                      }
                    >
                      {user.role ?? "user"}
                    </span>
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button
                      variant="link"
                      onClick={() => open({ kind: "user", user })}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="link"
                      className="text-danger-soft hover:text-danger-softer"
                      onClick={() =>
                        open({
                          kind: "confirm",
                          title: "Delete user",
                          description:
                            "Past jobs keep the raw id in triggeredBy.",
                          body: `Delete ${user.firstname} ${user.lastname}? Historical jobs will show an unresolved id.`,
                          endpoint: `DELETE /api/users/${user._id}`,
                          doneMessage: "User deleted",
                          action: () => usersApi.remove(user._id),
                          onDone: () =>
                            void queryClient.invalidateQueries({
                              queryKey: queryKeys.users,
                            }),
                        })
                      }
                    >
                      Delete
                    </Button>
                  </div>
                </DataGridRow>
              );
            })}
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
