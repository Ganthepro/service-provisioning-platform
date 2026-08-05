import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { MicroserviceDetail } from "@/features/microservices/microservice-detail";
import { jobsApi, microservicesApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";

export default async function MicroserviceDetailPage(
  props: PageProps<"/microservices/[id]">,
) {
  const { id } = await props.params;

  const [{ data: service, error }, { data: jobs }] = await Promise.all([
    prefetch(() => microservicesApi.get(id)),
    prefetch(() => jobsApi.list({ service: id, limit: 50, sort: "-createdAt" })),
  ]);

  return (
    <>
      <PageHeader
        title={service?.name ?? "Microservice"}
        breadcrumb={{ href: "/microservices", label: "Microservices" }}
      />
      <PageBody>
        <MicroserviceDetail
          id={id}
          initialService={service}
          initialJobs={jobs}
          initialError={error}
        />
      </PageBody>
    </>
  );
}
