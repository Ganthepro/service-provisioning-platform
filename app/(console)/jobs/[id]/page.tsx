import { JobDetail } from "@/features/jobs/job-detail";

/**
 * A thin shell: the title needs the fetched job's `serviceName`, and the data
 * now lives in a client store, so `PageHeader` is rendered by the view.
 */
export default async function JobDetailPage(props: PageProps<"/jobs/[id]">) {
  const { id } = await props.params;
  return <JobDetail id={id} />;
}
