import { PageHeader } from "@/components/layout/page-header";
import { PageBody } from "@/components/layout/page-body";
import { JobsView } from "@/features/jobs/jobs-view";
import { toJobQuery } from "@/features/jobs/query";
import { jobsApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";
import { jobFilters, listState } from "@/lib/search-params";

export default async function JobsPage(props: PageProps<"/jobs">) {
  const searchParams = await props.searchParams;
  const filters = jobFilters(searchParams);
  const state = listState(searchParams);

  const { data, error } = await prefetch(() =>
    jobsApi.list(toJobQuery(filters)),
  );

  return (
    <>
      <PageHeader title="Jobs" subtitle="initialize · build · deploy · destroy" />
      <PageBody>
        <JobsView
          filters={filters}
          listState={state}
          initialData={data}
          initialError={error}
        />
      </PageBody>
    </>
  );
}
