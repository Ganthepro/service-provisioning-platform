import { PageBody } from "@/components/layout/page-body";
import { ListSkeleton } from "@/components/ui/states";

/** Streams in while a route's server prefetch is still running. */
export default function ConsoleLoading() {
  return (
    <PageBody className="pt-[92px]">
      <ListSkeleton />
    </PageBody>
  );
}
