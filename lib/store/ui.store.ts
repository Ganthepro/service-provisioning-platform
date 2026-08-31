"use client";

import { create } from "zustand";
import type { Template, User } from "@/lib/api/types";

/**
 * Toast and modal state, which used to be two React contexts.
 *
 * As a store they need no provider above every caller, and — more usefully —
 * a mutation's `onDone` can invalidate a channel directly instead of being
 * handed a callback from wherever the dialog happened to be opened.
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
  | { kind: "template"; template?: Template }
  | { kind: "user"; user?: User }
  | ({ kind: "confirm" } & ConfirmRequest);

const TOAST_VISIBLE_MS = 3_800;

interface UiState {
  modal: ModalRequest | null;
  openModal: (request: ModalRequest) => void;
  closeModal: () => void;

  toast: string | null;
  notify: (message: string) => void;

  /** The off-canvas sidebar drawer shown below the `md` breakpoint. */
  sidebarOpen: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>()((set) => ({
  modal: null,
  openModal: (request) => set({ modal: request }),
  closeModal: () => set({ modal: null }),

  toast: null,
  notify: (message) => {
    set({ toast: message });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toast: null }), TOAST_VISIBLE_MS);
  },

  sidebarOpen: false,
  openSidebar: () => set({ sidebarOpen: true }),
  closeSidebar: () => set({ sidebarOpen: false }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));

/** Imperative access for non-React callers (mutation handlers, channels). */
export const notify = (message: string) => useUiStore.getState().notify(message);
export const openModal = (request: ModalRequest) =>
  useUiStore.getState().openModal(request);
export const closeModal = () => useUiStore.getState().closeModal();
