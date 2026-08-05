import type { ReactNode } from "react";
import { StoreLifecycle } from "@/components/layout/store-lifecycle";
import { ToastHost } from "@/components/ui/toast";
import { ModalHost } from "@/features/triggers/modal-host";

/**
 * There are no context providers left.
 *
 * Server state lives in zustand stores that are module singletons, and toast /
 * modal state moved there too — so all this mounts is the three client
 * components that need to exist somewhere: the store lifecycle, and the two
 * hosts that render whatever the UI store currently holds.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <>
      <StoreLifecycle />
      {children}
      <ModalHost />
      <ToastHost />
    </>
  );
}
