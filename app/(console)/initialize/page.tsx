import { PageBody } from "@/components/layout/page-body";
import { PageHeader } from "@/components/layout/page-header";
import { InitializeForm } from "@/features/triggers/initialize-form";

export default function InitializePage() {
  return (
    <>
      <PageHeader title="Initialize" subtitle="POST /api/jobs/initialize" />
      <PageBody>
        <InitializeForm />
      </PageBody>
    </>
  );
}
