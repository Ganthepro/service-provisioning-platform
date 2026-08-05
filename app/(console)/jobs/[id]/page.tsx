import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { JobDetail } from "@/features/jobs/job-detail";
import { jobsApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";

export default async function JobDetailPage(props: PageProps<"/jobs/[id]">) {
  const { id } = await props.params;
  const { data: job, error } = await prefetch(() => jobsApi.get(id));

  return (
    <>
      <PageHeader
        title={job?.serviceName ?? "Job"}
        subtitle={job ? `${job.type} job` : undefined}
        breadcrumb={{ href: "/jobs", label: "Jobs" }}
      />
      <PageBody>
        <JobDetail id={id} initialData={job} initialError={error} />
      </PageBody>
    </>
  );
}
