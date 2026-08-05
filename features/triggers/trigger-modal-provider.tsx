"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { TemplateResponseDto, UserResponseDto } from "@/lib/api/types";
import { BuildDialog } from "./build-dialog";
import { ConfirmDialog } from "./confirm-dialog";
import { DeployDialog } from "./deploy-dialog";
import { DestroyDialog } from "./destroy-dialog";
import { TemplateDialog } from "./template-dialog";
import { UserDialog } from "./user-dialog";

/**
 * One place owns every modal in the console, because the same dialogs are
 * opened from the sidebar, the dashboard and the detail screens. They are
 * client state rather than intercepting routes: none of them is addressable
 * by URL in the design.
 */

export interface ConfirmRequest {
  title: string;
  description: string;
  body: string;
  /** Monospace endpoint line shown inside the warning panel. */
  endpoint: string;
  confirmLabel?: string;
  doneMessage: string;
  action: () => Promise<unknown>;
  /** Called after the action resolves, e.g. to navigate away. */
  onDone?: () => void;
}

export type ModalRequest =
  | { kind: "build"; serviceId?: string }
  | { kind: "deploy"; serviceId?: string }
  | { kind: "destroy"; serviceId?: string }
  | { kind: "template"; template?: TemplateResponseDto }
  | { kind: "user"; user?: UserResponseDto }
  | ({ kind: "confirm" } & ConfirmRequest);

interface TriggerModalContextValue {
  open: (request: ModalRequest) => void;
  close: () => void;
}

const TriggerModalContext = createContext<TriggerModalContextValue | null>(
  null,
);

export function TriggerModalProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ModalRequest | null>(null);

  const open = useCallback((next: ModalRequest) => setRequest(next), []);
  const close = useCallback(() => setRequest(null), []);

  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <TriggerModalContext.Provider value={value}>
      {children}

      {/*
        Each dialog is mounted only while it is open, so its form state is
        initialised fresh from the request every time. That is what makes the
        reset-on-open effect unnecessary.
      */}
      {request?.kind === "build" ? (
        <BuildDialog serviceId={request.serviceId} onClose={close} />
      ) : null}
      {request?.kind === "deploy" ? (
        <DeployDialog serviceId={request.serviceId} onClose={close} />
      ) : null}
      {request?.kind === "destroy" ? (
        <DestroyDialog serviceId={request.serviceId} onClose={close} />
      ) : null}
      {request?.kind === "template" ? (
        <TemplateDialog template={request.template} onClose={close} />
      ) : null}
      {request?.kind === "user" ? (
        <UserDialog user={request.user} onClose={close} />
      ) : null}
      {request?.kind === "confirm" ? (
        <ConfirmDialog request={request} onClose={close} />
      ) : null}
    </TriggerModalContext.Provider>
  );
}

export function useTriggerModal(): TriggerModalContextValue {
  const ctx = useContext(TriggerModalContext);
  if (!ctx) {
    throw new Error(
      "useTriggerModal must be used inside <TriggerModalProvider>",
    );
  }
  return ctx;
}
