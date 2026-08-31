"use client";

import { Button } from "@/components/ui/button";
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
  Truncate,
} from "@/components/ui/data-grid";
import { SearchInput } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { openModal } from "@/lib/store/ui.store";
import { useUsers } from "@/lib/hooks/use-users";
import { searchUsers, USER_PAGE_SIZE } from "./query";
import { usersApi } from "@/lib/api/resources";
import { invalidateUsers } from "@/lib/store/user.store";
import type { User } from "@/lib/api/types";
import { initials } from "@/lib/format";
import type { UserFilters } from "@/lib/search-params";
import {
  useDebouncedValue,
  useFilterNavigation,
} from "@/lib/use-filter-navigation";

// The Role column is gone: the API exposes no role on UserResponseDto.
const COLUMNS = "minmax(170px,1.2fr) minmax(200px,1.5fr) 116px";
const MIN_WIDTH = 520;

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
const USER_COLUMN_LABELS = ["Name", "Email", ""] as const;

export function UsersView({
  filters,
}: {
  filters: UserFilters;
}) {
  const open = openModal;
  const navigate = useFilterNavigation("/users", filters);
  const [search, setSearch] = useDebouncedValue(filters.query, (query) =>
    navigate({ query }),
  );

  const query = useUsers({
    page: filters.page,
    limit: USER_PAGE_SIZE,
    sort: "firstname",
  });
  const page = query.data;
  const rows = searchUsers(query.items, search);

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
        <Button
          variant="primary"
          size="lg"
          className="py-[10px] text-[13px]"
          onClick={() => open({ kind: "user" })}
        >
          New user
        </Button>
      </div>

      {query.isLoading ? (
        <ListSkeleton rows={5} />
      ) : query.isError ? (
        <ErrorState
          status={query.error?.statusCode ?? "502 Bad Gateway"}
          messages={
            query.error?.messages ?? ["Could not reach the provisioning API."]
          }
          path={query.error?.path ?? "GET /api/users"}
          onRetry={query.refetch}
        />
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : page ? (
        <>
          <DataGrid>
            <DataGridHeader
              columns={COLUMNS}
              minWidth={MIN_WIDTH}
              labels={[...USER_COLUMN_LABELS]}
            />
            {rows.map((user: User) => {
              return (
                <DataGridRow
                  key={user._id}
                  columns={COLUMNS}
                  minWidth={MIN_WIDTH}
                  className="py-[14px]"
                  cells={[
                    {
                      label: USER_COLUMN_LABELS[0],
                      primary: true,
                      content: (
                        <div className="flex min-w-0 items-center gap-[10px]">
                          <span
                            aria-hidden
                            className="flex size-7 flex-none items-center justify-center rounded-full text-[11.5px] font-bold"
                            style={{
                              background: "rgb(255 255 255 / 0.07)",
                              color: "var(--color-ink-2)",
                            }}
                          >
                            {initials(user)}
                          </span>
                          <span className="min-w-0">
                            <span className="block overflow-hidden font-semibold text-ellipsis whitespace-nowrap">
                              {user.firstname} {user.lastname}
                            </span>
                            <span className="font-mono text-ink-7 mt-[2px] block text-[10.5px]">
                              {user._id}
                            </span>
                          </span>
                        </div>
                      ),
                    },
                    {
                      label: USER_COLUMN_LABELS[1],
                      content: (
                        <Truncate className="text-ink-3 text-[12.5px]">
                          {user.email}
                        </Truncate>
                      ),
                    },
                    {
                      label: USER_COLUMN_LABELS[2],
                      content: (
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
                                onDone: invalidateUsers,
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
              );
            })}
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
