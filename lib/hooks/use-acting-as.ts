"use client";

import type { User } from "@/lib/api/types";
import { useActingAsStore } from "@/lib/store/acting-as.store";
import { USER_LOOKUP_QUERY, useUsers } from "./use-users";

export interface ActingAs {
  /** The resolved user id to send as createdBy / triggeredBy / deployedBy. */
  actingAs: string;
  setActingAs: (id: string) => void;
  actingUser: User | null;
  users: readonly User[];
  isLoading: boolean;
}

/**
 * The "acting as" user, resolved.
 *
 * The store holds only the persisted id; the fallback to the first user is
 * derived here during render rather than written back, so a stored id for a
 * user who has since been deleted silently corrects itself. Writing the
 * fallback back into the store from an effect would look tidier and be wrong.
 */
export function useActingAs(): ActingAs {
  const { items: users, isLoading } = useUsers(USER_LOOKUP_QUERY);
  const stored = useActingAsStore((state) => state.userId);
  const setActingAs = useActingAsStore((state) => state.setUserId);

  const actingAs =
    stored && users.some((user) => user._id === stored)
      ? stored
      : (users[0]?._id ?? "");

  return {
    actingAs,
    setActingAs,
    actingUser: users.find((user) => user._id === actingAs) ?? null,
    users,
    isLoading,
  };
}
