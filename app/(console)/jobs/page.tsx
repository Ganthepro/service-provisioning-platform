import { PageHeader } from "@/components/layout/page-header";
import { PageBody } from "@/components/layout/page-body";
import { JobsView } from "@/features/jobs/jobs-view";
import { jobFilters } from "@/lib/search-params";

export default async function JobsPage(props: PageProps<"/jobs">) {
  const searchParams = await props.searchParams;
  const filters = jobFilters(searchParams);

  return (
    <>
      <PageHeader title="Jobs" subtitle="initialize · build · deploy · destroy" />
      <PageBody>
        <JobsView
          filters={filters}
        />
      </PageBody>
    </>
  );
}
