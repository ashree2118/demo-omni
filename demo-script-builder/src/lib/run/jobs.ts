import { randomUUID } from "crypto";
import type { RunEvent } from "@/lib/run/runner";

type RunJob = {
  id: string;
  sessionId: string;
  status: "pending" | "running" | "done" | "error";
  events: RunEvent[];
  error: string | null;
  subscribers: Set<(event: RunEvent) => void>;
  abortController: AbortController;
};

const jobs = new Map<string, RunJob>();

export function createRunJob(sessionId: string): RunJob {
  const id = randomUUID();
  const job: RunJob = {
    id,
    sessionId,
    status: "pending",
    events: [],
    error: null,
    subscribers: new Set(),
    abortController: new AbortController(),
  };
  jobs.set(id, job);
  return job;
}

export function getRunJob(id: string): RunJob | null {
  return jobs.get(id) ?? null;
}

function emit(job: RunJob, event: RunEvent) {
  job.events.push(event);
  for (const sub of job.subscribers) sub(event);
}

export function subscribeRunJob(
  id: string,
  listener: (event: RunEvent) => void,
): () => void {
  const job = jobs.get(id);
  if (!job) return () => {};

  for (const e of job.events) listener(e);
  job.subscribers.add(listener);
  return () => job.subscribers.delete(listener);
}

export function emitRunEvent(job: RunJob, event: RunEvent) {
  if (event.type === "run-done") job.status = "done";
  emit(job, event);
}

export function failRunJob(job: RunJob, message: string) {
  job.status = "error";
  job.error = message;
}

export function startRunJob(job: RunJob) {
  job.status = "running";
}

export function abortRunJob(id: string) {
  const job = jobs.get(id);
  if (job) job.abortController.abort();
}
