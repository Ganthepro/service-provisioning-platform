"use client";

import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { userLookupOptions } from "@/lib/api/queries";
import type { UserResponseDto } from "@/lib/api/types";

/**
 * The API has no session, but several DTOs need a `createdBy` / `triggeredBy`
 * / `deployedBy` user id. Rather than asking an operator to paste an ObjectId
 * into every form, the console keeps an "acting as" user, persisted locally.
 */

const STORAGE_KEY = "pc.actingAs";

/* ------------------------------------------------------------------ */
/* localStorage as an external store                                   */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep other tabs in step.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readStored(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private browsing or a blocked storage partition: the picker still
    // works for the session, it just will not persist.
    return null;
  }
}

function writeStored(id: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Non-fatal, see above.
  }
  emit();
}

/** Server render has no localStorage, so it always sees "unset". */
const serverSnapshot = () => null;

interface ActingAsContextValue {
  actingAs: string;
  setActingAs: (id: string) => void;
  actingUser: UserResponseDto | null;
  users: UserResponseDto[];
  isLoading: boolean;
}

const ActingAsContext = createContext<ActingAsContextValue | null>(null);

export function ActingAsProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = useQuery(userLookupOptions());
  const users = useMemo(() => data?.data ?? [], [data]);

  const stored = useSyncExternalStore(subscribe, readStored, serverSnapshot);

  // Fall back to the first user whenever the stored id is absent or stale.
  const actingAs =
    stored && users.some((u) => u._id === stored)
      ? stored
      : (users[0]?._id ?? "");

  const setActingAs = useCallback((id: string) => writeStored(id), []);

  const value = useMemo<ActingAsContextValue>(
    () => ({
      actingAs,
      setActingAs,
      actingUser: users.find((u) => u._id === actingAs) ?? null,
      users,
      isLoading,
    }),
    [actingAs, setActingAs, users, isLoading],
  );

  return (
    <ActingAsContext.Provider value={value}>
      {children}
    </ActingAsContext.Provider>
  );
}

export function useActingAs(): ActingAsContextValue {
  const ctx = useContext(ActingAsContext);
  if (!ctx) {
    throw new Error("useActingAs must be used inside <ActingAsProvider>");
  }
  return ctx;
}
