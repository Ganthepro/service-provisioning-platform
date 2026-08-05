"use client";

import { useUiStore } from "@/lib/store/ui.store";
import { BuildDialog } from "./build-dialog";
import { ConfirmDialog } from "./confirm-dialog";
import { DeployDialog } from "./deploy-dialog";
import { DestroyDialog } from "./destroy-dialog";
import { TemplateDialog } from "./template-dialog";
import { UserDialog } from "./user-dialog";

/**
 * Renders whichever dialog the UI store currently holds.
 *
 * Each is mounted only while open, so its Formik state initialises fresh from
 * the request every time — which is what makes a reset-on-open effect
 * unnecessary.
 */
export function ModalHost() {
  const modal = useUiStore((state) => state.modal);
  const close = useUiStore((state) => state.closeModal);

  if (!modal) return null;

  switch (modal.kind) {
    case "build":
      return <BuildDialog serviceId={modal.serviceId} onClose={close} />;
    case "deploy":
      return <DeployDialog serviceId={modal.serviceId} onClose={close} />;
    case "destroy":
      return <DestroyDialog serviceId={modal.serviceId} onClose={close} />;
    case "template":
      return <TemplateDialog template={modal.template} onClose={close} />;
    case "user":
      return <UserDialog user={modal.user} onClose={close} />;
    case "confirm":
      return <ConfirmDialog request={modal} onClose={close} />;
  }
}
