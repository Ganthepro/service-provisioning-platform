import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/mock/paginate";
import { findJob, store, withJobUrl } from "@/lib/mock/store";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/jobs/[id]">,
) {
  const { id } = await ctx.params;
  const job = findJob(id);
  if (!job) return errorResponse(404, "Job not found", `/api/jobs/${id}`);
  return Response.json(withJobUrl(job));
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/jobs/[id]">,
) {
  const { id } = await ctx.params;
  const index = store.jobs.findIndex((j) => j._id === id);
  if (index === -1) {
    return errorResponse(404, "Job not found", `/api/jobs/${id}`);
  }
  // Audit record only — nothing is torn down in Jenkins.
  store.jobs.splice(index, 1);
  return new Response(null, { status: 204 });
}
