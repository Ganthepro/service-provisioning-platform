import type { NextRequest } from "next/server";
import type {
  InitializeJobDto,
  MicroserviceResponseDto,
  TriggerInitializeDto,
} from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import {
  findTemplate,
  newId,
  simulatePipeline,
  store,
  withJobUrl,
} from "@/lib/mock/store";
import { required, SERVICE_NAME_PATTERN } from "@/lib/mock/validate";

const PATH = "/api/jobs/initialize";

/**
 * The endpoint that actually creates a Microservice: it writes the record and
 * kicks off the provisioning pipeline in one call.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<TriggerInitializeDto>;
  const errors: string[] = [];
  const serviceName = body.serviceName?.trim() ?? "";

  required(serviceName, "serviceName", errors);
  if (serviceName && !SERVICE_NAME_PATTERN.test(serviceName)) {
    errors.push("serviceName must be lowercase and hyphenated");
  }
  if (!body.templateId) errors.push("templateId must be a mongodb id");
  required(body.createdBy, "createdBy", errors);
  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const template = findTemplate(body.templateId as string);
  if (!template) return errorResponse(404, "Template not found", PATH);

  if (store.microservices.some((m) => m.name === serviceName)) {
    return errorResponse(
      400,
      `A microservice named ${serviceName} already exists`,
      PATH,
    );
  }

  const service: MicroserviceResponseDto = {
    _id: newId(),
    name: serviceName,
    template: template.name,
    templateId: template._id,
    createdBy: body.createdBy as string,
    lastDeploy: null,
    sourceRepoUrl: null,
    configRepoUrl: null,
    createdAt: new Date().toISOString(),
  };

  const job: InitializeJobDto = {
    _id: newId(),
    type: "initialize",
    status: "running",
    serviceName,
    service: service._id,
    createdAt: new Date().toISOString(),
    triggeredBy: body.createdBy as string,
    template: template._id,
  };

  store.microservices.unshift(service);
  store.jobs.unshift(job);
  simulatePipeline(job._id);

  return Response.json(withJobUrl(job), { status: 201 });
}
