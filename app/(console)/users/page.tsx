import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { UsersView } from "@/features/users/users-view";
import { userFilters } from "@/lib/search-params";

export default async function UsersPage(props: PageProps<"/users">) {
  const searchParams = await props.searchParams;
  const filters = userFilters(searchParams);

  return (
    <>
      <PageHeader
        title="Users"
      />
      <PageBody>
        <UsersView
          filters={filters}
        />
      </PageBody>
    </>
  );
}
