import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { MicroservicesView } from "@/features/microservices/microservices-view";
import { toMicroserviceQuery } from "@/features/microservices/query";
import { microservicesApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";
import { listState, microserviceFilters } from "@/lib/search-params";

export default async function MicroservicesPage(
  props: PageProps<"/microservices">,
) {
  const searchParams = await props.searchParams;
  const filters = microserviceFilters(searchParams);
  const state = listState(searchParams);

  const { data, error } = await prefetch(() =>
    microservicesApi.list(toMicroserviceQuery(filters)),
  );

  return (
    <>
      <PageHeader
        title="Microservices"
        subtitle={data ? `${data.meta.total} records` : undefined}
      />
      <PageBody>
        <MicroservicesView
          filters={filters}
          listState={state}
          initialData={data}
          initialError={error}
        />
      </PageBody>
    </>
  );
}
