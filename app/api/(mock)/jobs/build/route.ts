import type { NextRequest } from "next/server";
import type { BuildJobDto, TriggerBuildDto } from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import {
  findMicroservice,
  newId,
  simulatePipeline,
  store,
  withJobUrl,
} from "@/lib/mock/store";
import { required } from "@/lib/mock/validate";

const PATH = "/api/jobs/build";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<TriggerBuildDto>;
  const errors: string[] = [];

  required(body.microserviceId, "microserviceId", errors);
  required(body.version, "version", errors);
  required(body.branch, "branch", errors);
  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const service = findMicroservice(body.microserviceId as string);
  if (!service) return errorResponse(404, "Microservice not found", PATH);

  const job: BuildJobDto = {
    _id: newId(),
    type: "build",
    status: "running",
    serviceName: service.name,
    service: service._id,
    createdAt: new Date().toISOString(),
    version: body.version as string,
    branch: body.branch as string,
  };
  store.jobs.unshift(job);
  simulatePipeline(job._id);

  return Response.json(withJobUrl(job), { status: 201 });
}
