import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { PodsView } from "@/features/pods/pods-view";
import { podFilters } from "@/lib/search-params";

export default async function PodsPage(props: PageProps<"/pods">) {
  const searchParams = await props.searchParams;
  const filters = podFilters(searchParams);

  return (
    <>
      <PageHeader title="Pods" />
      <PageBody>
        <PodsView filters={filters} />
      </PageBody>
    </>
  );
}
