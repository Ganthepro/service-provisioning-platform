import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import {
  DASHBOARD_JOB_LIMIT,
  DashboardView,
} from "@/features/dashboard/dashboard-view";
import { jobsApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";
import { listState } from "@/lib/search-params";

export default async function DashboardPage(props: PageProps<"/">) {
  const searchParams = await props.searchParams;
  const state = listState(searchParams);

  const { data, error } = await prefetch(() =>
    jobsApi.list({ limit: DASHBOARD_JOB_LIMIT, sort: "-createdAt" }),
  );

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Everything moving through the platform right now"
      />
      <PageBody>
        <DashboardView
          listState={state}
          initialData={data}
          initialError={error}
        />
      </PageBody>
    </>
  );
}
