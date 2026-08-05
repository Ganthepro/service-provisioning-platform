import { MicroserviceDetail } from "@/features/microservices/microservice-detail";

/**
 * A thin shell: the title needs the fetched service's name, and the data now
 * lives in a client store, so `PageHeader` is rendered by the view.
 */
export default async function MicroserviceDetailPage(
  props: PageProps<"/microservices/[id]">,
) {
  const { id } = await props.params;
  return <MicroserviceDetail id={id} />;
}
