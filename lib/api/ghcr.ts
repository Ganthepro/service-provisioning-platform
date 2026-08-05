import { internalHttp } from "./client";

/**
 * Image tags published to the GitHub Container Registry.
 *
 * Not part of the provisioning API — it has no endpoint for this, so a deploy
 * used to mean typing a version string from memory. The Jenkins job builds the
 * same list with an Active Choices script against
 * `GET /users/{owner}/packages/container/{package}/versions`; this is that
 * lookup, moved to where the operator picks the version.
 *
 * The request goes to **our own** Route Handler rather than to GitHub: the
 * registry token must not leave the server. See `app/api/ghcr/versions`.
 */

/** One tag on one manifest. A digest with three tags produces three of these. */
export interface ImageVersion {
  /** The tag as pushed: `1.4.2`, `latest`, `main-a1b2c3d`. */
  tag: string;
  /** The manifest digest the tag points at — `sha256:…`, what deploy sends. */
  digest: string;
  /** ISO 8601, from GitHub's `updated_at`. */
  updatedAt: string;
}

export interface ImageVersionListQuery {
  /** The GHCR package name, which is the microservice's `name`. */
  package: string;
}

export interface ImageVersionsResponse {
  data: ImageVersion[];
}

/**
 * `503` means the lookup is not configured (no token), which the deploy dialog
 * treats as "fall back to typing the tag" rather than as a failure.
 */
export const GHCR_UNCONFIGURED = 503;

export const ghcrApi = {
  listVersions: (
    packageName: string,
    { signal }: { signal?: AbortSignal } = {},
  ) =>
    internalHttp
      .get<ImageVersionsResponse>("/ghcr/versions", {
        params: { package: packageName } satisfies ImageVersionListQuery,
        signal,
      })
      .then((response) => response.data.data),
};
