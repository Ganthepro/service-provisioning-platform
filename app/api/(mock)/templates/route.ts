import type { NextRequest } from "next/server";
import type { CreateTemplateDto, TemplateResponseDto } from "@/lib/api/types";
import { applyList, errorResponse } from "@/lib/mock/paginate";
import { newId, store } from "@/lib/mock/store";
import { isUrl, required } from "@/lib/mock/validate";

const PATH = "/api/templates";

export async function GET(request: NextRequest) {
  return Response.json(
    applyList(store.templates, request.nextUrl.searchParams, {
      searchFields: ["name", "repositoryUrl"],
      defaultSort: "name",
    }),
  );
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<CreateTemplateDto>;
  const errors: string[] = [];

  required(body.name, "name", errors);
  if (!isUrl(body.repositoryUrl)) {
    errors.push("repositoryUrl must be a URL address");
  }
  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const template: TemplateResponseDto = {
    _id: newId(),
    name: body.name as string,
    repositoryUrl: body.repositoryUrl as string,
  };
  store.templates.push(template);

  return Response.json(template, { status: 201 });
}
