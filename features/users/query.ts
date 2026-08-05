import type { User } from "@/lib/api/types";

/** Sized to hold the whole collection so client-side search sees everything. */
export const USER_PAGE_SIZE = 100;

/**
 * Substring search over the fetched page. The server's `?query=` returns 0
 * rows for every value and there is no other user filter — the DTO carries no
 * role, so `?role=` matches nothing either.
 */
export function searchUsers(
  users: readonly User[],
  query: string,
): readonly User[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return users;
  return users.filter(
    (user) =>
      `${user.firstname} ${user.lastname}`.toLowerCase().includes(needle) ||
      user.email.toLowerCase().includes(needle),
  );
}
