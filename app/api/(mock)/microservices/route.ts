import type { NextRequest } from "next/server";
import type {
  CreateMicroserviceDto,
  MicroserviceResponseDto,
} from "@/lib/api/types";
import { applyList, errorResponse } from "@/lib/mock/paginate";
import { findTemplate, findUser, newId, store } from "@/lib/mock/store";
import { required } from "@/lib/mock/validate";

const PATH = "/api/microservices";

export async function GET(request: NextRequest) {
  const params = new URLSearchParams(request.nextUrl.searchParams);

  // `template` filters by template id, but the DTO exposes the resolved name
  // under that key — remap so the generic equality filter lines up.
  const templateId = params.get("template");
  if (templateId) {
    params.delete("template");
    params.set("templateId", templateId);
  }

  return Response.json(
    applyList(store.microservices, params, {
      searchFields: ["name", "template"],
      defaultSort: "-createdAt",
    }),
  );
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<CreateMicroserviceDto>;
  const errors: string[] = [];

  required(body.name, "name", errors);
  required(body.createdBy, "createdBy", errors);
  required(body.template, "template", errors);
  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const template = findTemplate(body.template as string);
  if (!template) return errorResponse(404, "Template not found", PATH);
  if (!findUser(body.createdBy as string)) {
    return errorResponse(404, "User not found", PATH);
  }

  const service: MicroserviceResponseDto = {
    _id: newId(),
    name: body.name as string,
    template: template.name,
    templateId: template._id,
    createdBy: body.createdBy as string,
    lastDeploy: null,
    sourceRepoUrl: null,
    configRepoUrl: null,
    createdAt: new Date().toISOString(),
  };
  store.microservices.unshift(service);

  return Response.json(service, { status: 201 });
}
