"use client";

import { Select } from "@/components/ui/select";
import { useActingAs } from "@/lib/hooks/use-acting-as";

/**
 * The API has no session, so forms that need a `createdBy` / `triggeredBy` /
 * `deployedBy` id read it from here instead of asking for an ObjectId.
 */
export function ActingAsPicker() {
  const { actingAs, setActingAs, users, isLoading } = useActingAs();

  return (
    <div className="bg-surface border-line-3 flex items-center gap-[9px] rounded-[var(--radius-field)] border py-[6px] pr-[10px] pl-3">
      <span className="text-ink-6 text-[10.5px] font-bold tracking-[.08em] uppercase">
        Acting as
      </span>
      {isLoading || users.length === 0 ? (
        <span className="text-ink-4 text-[13px] font-semibold">—</span>
      ) : (
        <Select
          ariaLabel="Acting as user"
          value={actingAs}
          onValueChange={setActingAs}
          options={users.map((user) => ({
            value: user._id,
            label: `${user.firstname} ${user.lastname}`,
          }))}
          className="text-ink border-none bg-transparent p-0 text-[13px] font-semibold hover:bg-transparent"
        />
      )}
    </div>
  );
}
