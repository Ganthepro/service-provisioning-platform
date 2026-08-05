import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { MicroservicesView } from "@/features/microservices/microservices-view";
import { microserviceFilters } from "@/lib/search-params";

export default async function MicroservicesPage(
  props: PageProps<"/microservices">,
) {
  const searchParams = await props.searchParams;
  const filters = microserviceFilters(searchParams);

  return (
    <>
      <PageHeader
        title="Microservices"
      />
      <PageBody>
        <MicroservicesView
          filters={filters}
        />
      </PageBody>
    </>
  );
}
