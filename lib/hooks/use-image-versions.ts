"use client";

import { useCallback, useEffect } from "react";
import type { ApiError } from "@/lib/api/client";
import { GHCR_UNCONFIGURED, type ImageVersion } from "@/lib/api/ghcr";
import { idleOf } from "@/lib/store/entry";
import { imageVersionChannel, useImageStore } from "@/lib/store/image.store";
import { EMPTY_LIST } from "./types";

export interface ImageVersionsResult {
  items: readonly ImageVersion[];
  error: ApiError | undefined;
  isLoading: boolean;
  isError: boolean;
  /**
   * No registry token is configured, so there is nothing to pick from — the
   * deploy dialog falls back to a plain text field rather than showing an
   * error the operator cannot act on.
   */
  isUnavailable: boolean;
  refetch: () => void;
}

/**
 * The tags published for one image. Pass `null` to skip — the deploy dialog
 * has no package name until a microservice is chosen.
 */
export function useImageVersions(
  packageName: string | null,
): ImageVersionsResult {
  useEffect(() => {
    if (packageName === null) return;
    return imageVersionChannel.subscribe(packageName);
  }, [packageName]);

  const entry = useImageStore((state) =>
    packageName === null
      ? idleOf<readonly ImageVersion[]>()
      : (state.versions[packageName] ?? idleOf<readonly ImageVersion[]>()),
  );

  const refetch = useCallback(() => {
    if (packageName !== null) void imageVersionChannel.refetch(packageName);
  }, [packageName]);

  return {
    items: entry.data ?? (EMPTY_LIST as readonly ImageVersion[]),
    error: entry.error,
    isLoading:
      packageName !== null &&
      entry.data === undefined &&
      entry.status !== "error",
    isError: entry.status === "error",
    isUnavailable: entry.error?.statusCode === GHCR_UNCONFIGURED,
    refetch,
  };
}
