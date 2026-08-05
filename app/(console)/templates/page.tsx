import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { TemplatesView } from "@/features/templates/templates-view";
import { templateFilters } from "@/lib/search-params";

export default async function TemplatesPage(props: PageProps<"/templates">) {
  const searchParams = await props.searchParams;
  const filters = templateFilters(searchParams);

  return (
    <>
      <PageHeader
        title="Templates"
      />
      <PageBody>
        <TemplatesView
          filters={filters}
        />
      </PageBody>
    </>
  );
}
