import type { NextRequest } from "next/server";
import type { UpdateTemplateDto } from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import { findTemplate, store } from "@/lib/mock/store";
import { isUrl } from "@/lib/mock/validate";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/templates/[id]">,
) {
  const { id } = await ctx.params;
  const template = findTemplate(id);
  if (!template) {
    return errorResponse(404, "Template not found", `/api/templates/${id}`);
  }
  return Response.json(template);
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/templates/[id]">,
) {
  const { id } = await ctx.params;
  const path = `/api/templates/${id}`;
  const template = findTemplate(id);
  if (!template) return errorResponse(404, "Template not found", path);

  const body = (await request.json()) as UpdateTemplateDto;
  const errors: string[] = [];

  if (body.name !== undefined && body.name === "") {
    errors.push("name should not be empty");
  }
  if (body.repositoryUrl !== undefined && !isUrl(body.repositoryUrl)) {
    errors.push("repositoryUrl must be a URL address");
  }
  if (errors.length > 0) return errorResponse(400, errors, path);

  if (body.name !== undefined) template.name = body.name;
  if (body.repositoryUrl !== undefined) {
    template.repositoryUrl = body.repositoryUrl;
  }

  // Microservices carry the resolved template name, so keep them in step.
  for (const service of store.microservices) {
    if (service.templateId === template._id) service.template = template.name;
  }

  return Response.json(template);
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/templates/[id]">,
) {
  const { id } = await ctx.params;
  const index = store.templates.findIndex((t) => t._id === id);
  if (index === -1) {
    return errorResponse(404, "Template not found", `/api/templates/${id}`);
  }
  store.templates.splice(index, 1);
  return new Response(null, { status: 204 });
}
