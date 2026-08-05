import type { NextRequest } from "next/server";
import type { UpdateMicroserviceDto } from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import {
  findMicroservice,
  findMicroserviceByName,
  store,
} from "@/lib/mock/store";
import { isUrl } from "@/lib/mock/validate";

/**
 * Note the asymmetry in the real API, reproduced here rather than smoothed
 * away: GET and DELETE key off the microservice **id**, while PATCH keys off
 * its **name**.
 */

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/microservices/[id]">,
) {
  const { id } = await ctx.params;
  const service = findMicroservice(id);
  if (!service) {
    return errorResponse(
      404,
      "Microservice not found",
      `/api/microservices/${id}`,
    );
  }
  return Response.json(service);
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/microservices/[id]">,
) {
  // The segment carries a service *name* on this verb.
  const { id: name } = await ctx.params;
  const path = `/api/microservices/${name}`;
  const service = findMicroserviceByName(name);
  if (!service) return errorResponse(404, "Microservice not found", path);

  const body = (await request.json()) as Partial<UpdateMicroserviceDto>;
  const errors: string[] = [];

  // The DTO requires both URLs together.
  if (!isUrl(body.sourceRepoUrl)) {
    errors.push("sourceRepoUrl must be a URL address");
  }
  if (!isUrl(body.configRepoUrl)) {
    errors.push("configRepoUrl must be a URL address");
  }
  if (errors.length > 0) return errorResponse(400, errors, path);

  service.sourceRepoUrl = body.sourceRepoUrl as string;
  service.configRepoUrl = body.configRepoUrl as string;

  return Response.json(service);
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/microservices/[id]">,
) {
  const { id } = await ctx.params;
  const index = store.microservices.findIndex((m) => m._id === id);
  if (index === -1) {
    return errorResponse(
      404,
      "Microservice not found",
      `/api/microservices/${id}`,
    );
  }
  // Record-only delete. The console uses POST /api/jobs/destroy instead.
  store.microservices.splice(index, 1);
  return new Response(null, { status: 204 });
}
