import type { NextRequest } from "next/server";
import type { DestroyJobDto, TriggerDestroyDto } from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import {
  findMicroservice,
  newId,
  simulatePipeline,
  store,
  withJobUrl,
} from "@/lib/mock/store";
import { required } from "@/lib/mock/validate";

const PATH = "/api/jobs/destroy";

/**
 * Tears the microservice down. The record itself is only removed once the
 * pipeline reports `success` — see `simulatePipeline`.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<TriggerDestroyDto>;
  const errors: string[] = [];

  required(body.microserviceId, "microserviceId", errors);
  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const service = findMicroservice(body.microserviceId as string);
  if (!service) return errorResponse(404, "Microservice not found", PATH);

  const job: DestroyJobDto = {
    _id: newId(),
    type: "destroy",
    status: "running",
    serviceName: service.name,
    // Destroy jobs keep no microservice reference.
    service: null,
    createdAt: new Date().toISOString(),
  };
  store.jobs.unshift(job);
  simulatePipeline(job._id);

  return Response.json(withJobUrl(job), { status: 201 });
}
