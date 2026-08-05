import { NextResponse, type NextRequest } from "next/server";
import type { ImageVersion, ImageVersionsResponse } from "@/lib/api/ghcr";
import type { ErrorResponse } from "@/lib/api/types";

/**
 * `GET /api/ghcr/versions?package=<name>` — the tags published for one image.
 *
 * This is the console's only server-side fetch, and it exists for one reason:
 * the GitHub registry token. Reading `ghcr.io` package versions needs a PAT
 * with `read:packages`, and anything in a `NEXT_PUBLIC_` variable is served to
 * every browser that loads the app. So the token stays here, and the browser
 * asks this route instead.
 *
 * It mirrors the Active Choices script the Jenkins deploy job uses: page
 * through `/versions?per_page=100`, and flatten
 * `metadata.container.tags` into one row per tag.
 *
 * Errors use the provisioning API's envelope so `ApiError` and the shared error
 * panels handle them without a special case.
 */

const GITHUB_API = "https://api.github.com";
const PAGE_SIZE = 100;
/** 2,000 versions. A guard against paging forever, not a real expectation. */
const MAX_PAGES = 20;
const TIMEOUT_MS = 10_000;

/** The subset of GitHub's package-version object this route reads. */
interface GithubPackageVersion {
  /** The manifest digest, `sha256:…`. */
  name: string;
  updated_at: string;
  metadata?: { container?: { tags?: string[] } };
}

const PATH = "/api/ghcr/versions";

function fail(statusCode: number, message: string | string[]) {
  return NextResponse.json<ErrorResponse>(
    { statusCode, message, path: PATH, timestamp: new Date().toISOString() },
    { status: statusCode },
  );
}

export async function GET(request: NextRequest) {
  const packageName = request.nextUrl.searchParams.get("package")?.trim();
  if (!packageName) return fail(400, "package should not be empty");

  const token = process.env.GITHUB_REGISTRY_TOKEN;
  if (!token) {
    return fail(503, [
      "Image tag lookup is not configured.",
      "Set GITHUB_REGISTRY_TOKEN to a token with `read:packages` to list versions from GHCR.",
    ]);
  }

  // `users/…` for a personal account, `orgs/…` for an organisation — GitHub
  // rejects the wrong one with a 404, so it has to be told which.
  const scope = process.env.GHCR_OWNER_TYPE === "orgs" ? "orgs" : "users";
  const owner = process.env.GHCR_OWNER;
  if (!owner) {
    return fail(503, [
      "Image tag lookup is not configured.",
      "Set GHCR_OWNER to the GitHub username or organization name.",
    ]);
  }
  const endpoint =
    `${GITHUB_API}/${scope}/${encodeURIComponent(owner)}` +
    `/packages/container/${encodeURIComponent(packageName)}/versions`;

  const versions: ImageVersion[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    let response: Response;
    try {
      response = await fetch(`${endpoint}?per_page=${PAGE_SIZE}&page=${page}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (error) {
      return fail(502, [
        "Could not reach the GitHub package registry.",
        error instanceof Error ? error.message : "The request failed.",
      ]);
    }

    // Nothing has been pushed under this name yet. An empty list, not an error:
    // a service can exist before its first build.
    if (response.status === 404) break;

    if (!response.ok) {
      const detail = await response
        .json()
        .then((body: { message?: string }) => body?.message)
        .catch(() => undefined);
      return fail(response.status, [
        `GitHub answered ${response.status} for ${owner}/${packageName}.`,
        ...(detail ? [detail] : []),
      ]);
    }

    const batch = (await response.json()) as GithubPackageVersion[];
    for (const version of batch) {
      for (const tag of version.metadata?.container?.tags ?? []) {
        versions.push({
          tag,
          digest: version.name,
          updatedAt: version.updated_at,
        });
      }
    }

    // A short page is the last page — the same test the Jenkins script makes.
    if (batch.length < PAGE_SIZE) break;
  }

  return NextResponse.json<ImageVersionsResponse>({ data: versions });
}
