import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { UsersView } from "@/features/users/users-view";
import { DEFAULT_PAGE_SIZE } from "@/lib/api/queries";
import { usersApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";
import { listState, userFilters } from "@/lib/search-params";

export default async function UsersPage(props: PageProps<"/users">) {
  const searchParams = await props.searchParams;
  const filters = userFilters(searchParams);
  const state = listState(searchParams);

  const { data, error } = await prefetch(() =>
    usersApi.list({
      query: filters.query || undefined,
      role: filters.role || undefined,
      page: filters.page,
      limit: DEFAULT_PAGE_SIZE,
      sort: "firstname",
    }),
  );

  return (
    <>
      <PageHeader
        title="Users"
        subtitle={data ? `${data.meta.total} accounts` : undefined}
      />
      <PageBody>
        <UsersView
          filters={filters}
          listState={state}
          initialData={data}
          initialError={error}
        />
      </PageBody>
    </>
  );
}
