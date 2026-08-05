import type {
  JobResponseDto,
  MicroserviceResponseDto,
  TemplateResponseDto,
  UserResponseDto,
} from "@/lib/api/types";
import { JOBS, MICROSERVICES, TEMPLATES, USERS } from "./fixtures";

/**
 * In-memory stand-in for the provisioning API's database.
 *
 * Held on `globalThis` so the data survives the module reloads the dev server
 * does on every edit — otherwise a newly triggered job would vanish mid-poll.
 */
interface MockStore {
  users: UserResponseDto[];
  templates: TemplateResponseDto[];
  microservices: MicroserviceResponseDto[];
  jobs: JobResponseDto[];
}

const globalRef = globalThis as typeof globalThis & {
  __provisioningMockStore?: MockStore;
};

export const store: MockStore = (globalRef.__provisioningMockStore ??= {
  users: [...USERS],
  templates: [...TEMPLATES],
  microservices: [...MICROSERVICES],
  jobs: [...JOBS],
});

/** Mongo-ish ObjectId: 24 hex characters. */
export function newId(): string {
  const hex = "0123456789abcdef";
  let out = "66";
  for (let i = 0; i < 22; i += 1) {
    out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}

export function jenkinsUrl(job: Pick<JobResponseDto, "type" | "buildNumber">) {
  return `https://jenkins.internal/job/${job.type}/${job.buildNumber}/`;
}

/**
 * Attach the derived `jobUrl` the real API returns. It is deliberately still
 * emitted with an `undefined` build number when Jenkins has not queued the job
 * yet — the UI is responsible for withholding the link in that case.
 */
export function withJobUrl(job: JobResponseDto): JobResponseDto {
  return { ...job, jobUrl: jenkinsUrl(job) };
}

/**
 * Stands in for the Jenkins status callback: the pipeline picks the job up a
 * few seconds after it is triggered, then settles it. Without this, nothing
 * in the console would ever exercise the polling paths.
 */
const ASSIGN_BUILD_AFTER_MS = 4_000;
const SETTLE_AFTER_MS = 11_000;

export function simulatePipeline(jobId: string) {
  setTimeout(() => {
    const job = store.jobs.find((j) => j._id === jobId);
    if (!job) return;
    if (job.buildNumber === undefined || job.buildNumber === null) {
      job.buildNumber = 1 + Math.floor(Math.random() * 400);
    }
  }, ASSIGN_BUILD_AFTER_MS);

  setTimeout(() => {
    const job = store.jobs.find((j) => j._id === jobId);
    if (!job) return;
    job.status = "success";

    // A successful destroy removes the microservice record for good.
    if (job.type === "destroy") {
      store.microservices = store.microservices.filter(
        (m) => m.name !== job.serviceName,
      );
    }
  }, SETTLE_AFTER_MS);
}

export function findUser(id: string) {
  return store.users.find((u) => u._id === id);
}

export function findTemplate(id: string) {
  return store.templates.find((t) => t._id === id);
}

export function findMicroservice(id: string) {
  return store.microservices.find((m) => m._id === id);
}

export function findMicroserviceByName(name: string) {
  return store.microservices.find((m) => m.name === name);
}

export function findJob(id: string) {
  return store.jobs.find((j) => j._id === id);
}
