"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * The API has no session, but several DTOs need a `createdBy` / `triggeredBy`
 * / `deployedBy` user id. Rather than asking an operator to paste an ObjectId
 * into every form, the console keeps an "acting as" user id here.
 *
 * Only the id is stored. Resolving it to a user — and falling back to the
 * first one when it is empty or stale — is derived during render in
 * `useActingAs`, so a stored id for a deleted user self-corrects.
 */
interface ActingAsState {
  userId: string;
  setUserId: (id: string) => void;
}

export const useActingAsStore = create<ActingAsState>()(
  persist(
    (set) => ({
      userId: "",
      setUserId: (userId) => set({ userId }),
    }),
    {
      name: "pc.actingAs",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      /**
       * Rehydrate explicitly after mount instead of at module evaluation.
       *
       * Reading through `useStore` would be safe either way — zustand v5 uses
       * `getInitialState()` as the server snapshot — but an imperative
       * `getState().userId` inside a submit handler would otherwise observe a
       * value whose timing depends on chunk load order. This makes the moment
       * explicit; see `ActingAsHydrator`.
       */
      skipHydration: true,
    },
  ),
);
