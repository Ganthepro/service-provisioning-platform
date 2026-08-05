import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { TemplatesView } from "@/features/templates/templates-view";
import { DEFAULT_PAGE_SIZE } from "@/lib/api/queries";
import { templatesApi } from "@/lib/api/resources";
import { prefetch } from "@/lib/api/server";
import { listState, templateFilters } from "@/lib/search-params";

export default async function TemplatesPage(props: PageProps<"/templates">) {
  const searchParams = await props.searchParams;
  const filters = templateFilters(searchParams);
  const state = listState(searchParams);

  const { data, error } = await prefetch(() =>
    templatesApi.list({
      query: filters.query || undefined,
      page: filters.page,
      limit: DEFAULT_PAGE_SIZE,
      sort: "name",
    }),
  );

  return (
    <>
      <PageHeader
        title="Templates"
        subtitle={data ? `${data.meta.total} scaffolds` : undefined}
      />
      <PageBody>
        <TemplatesView
          filters={filters}
          listState={state}
          initialData={data}
          initialError={error}
        />
      </PageBody>
    </>
  );
}
