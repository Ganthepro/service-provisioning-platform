import type { NextRequest } from "next/server";
import type { DeployJobDto, Environment, TriggerDeployDto } from "@/lib/api/types";
import { errorResponse } from "@/lib/mock/paginate";
import {
  findMicroservice,
  newId,
  simulatePipeline,
  store,
  withJobUrl,
} from "@/lib/mock/store";
import { enumMessage, oneOf, required } from "@/lib/mock/validate";

const PATH = "/api/jobs/deploy";
const ENVIRONMENTS: Environment[] = ["dev", "staging", "prod"];

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<TriggerDeployDto>;
  const errors: string[] = [];

  required(body.service, "service", errors);
  required(body.deployedBy, "deployedBy", errors);
  required(body.version, "version", errors);
  required(body.digest, "digest", errors);
  if (!oneOf(body.targetEnv, ENVIRONMENTS)) {
    errors.push(enumMessage("targetEnv", ENVIRONMENTS));
  }
  if (errors.length > 0) return errorResponse(400, errors, PATH);

  const service = findMicroservice(body.service as string);
  if (!service) return errorResponse(404, "Microservice not found", PATH);

  const job: DeployJobDto = {
    _id: newId(),
    type: "deploy",
    status: "running",
    serviceName: service.name,
    service: service._id,
    createdAt: new Date().toISOString(),
    triggeredBy: body.deployedBy as string,
    targetEnv: body.targetEnv as Environment,
    version: body.version as string,
    digest: body.digest as string,
  };
  store.jobs.unshift(job);
  service.lastDeploy = job._id;
  simulatePipeline(job._id);

  return Response.json(withJobUrl(job), { status: 201 });
}
