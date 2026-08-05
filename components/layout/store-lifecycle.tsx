"use client";

import { useEffect } from "react";
import { useActingAsStore } from "@/lib/store/acting-as.store";
import { wakeChannels } from "@/lib/store/channel";
import { jobDetailChannel, jobListChannel } from "@/lib/store/job.store";
import { microserviceListChannel } from "@/lib/store/microservice.store";

/**
 * Mounted once by the console shell. Renders nothing; it exists so the two
 * pieces of store lifecycle that need the browser happen at a defined moment
 * rather than at module-evaluation time.
 *
 * Both effects only subscribe to external systems and return their cleanup —
 * no setState, so neither trips `react-hooks/set-state-in-effect`.
 */
export function StoreLifecycle() {
  // Read the persisted acting-as id. `persist` is configured with
  // `skipHydration`, so this is the only place localStorage is touched.
  useEffect(() => {
    void useActingAsStore.persist.rehydrate();

    // `persist` does not watch for cross-tab writes on its own; the previous
    // useSyncExternalStore implementation did, and that behaviour is worth
    // keeping.
    const onStorage = (event: StorageEvent) => {
      if (event.key === "pc.actingAs") void useActingAsStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Polling pauses on a hidden tab; refetch once when it comes back.
  useEffect(
    () =>
      wakeChannels([jobListChannel, jobDetailChannel, microserviceListChannel]),
    [],
  );

  return null;
}
