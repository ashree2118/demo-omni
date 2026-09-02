import { randomUUID } from "crypto";
import type { CrawlProgressEvent } from "@/lib/crawl/crawl";

type CrawlJob = {
  id: string;
  url: string;
  status: "pending" | "running" | "done" | "error";
  events: CrawlProgressEvent[];
  sessionId: string | null;
  pageCount: number;
  elementCount: number;
  error: string | null;
  subscribers: Set<(event: CrawlProgressEvent | CrawlDoneEvent) => void>;
  abortController: AbortController;
};

export type CrawlDoneEvent = {
  type: "crawl-done";
  sessionId: string;
  pageCount: number;
  elementCount: number;
};

export type CrawlErrorEvent = {
  type: "crawl-error";
  message: string;
};

const jobs = new Map<string, CrawlJob>();

export function createCrawlJob(url: string): CrawlJob {
  const id = randomUUID();
  const job: CrawlJob = {
    id,
    url,
    status: "pending",
    events: [],
    sessionId: null,
    pageCount: 0,
    elementCount: 0,
    error: null,
    subscribers: new Set(),
    abortController: new AbortController(),
  };
  jobs.set(id, job);
  return job;
}

export function getCrawlJob(id: string): CrawlJob | null {
  return jobs.get(id) ?? null;
}

function emit(job: CrawlJob, event: CrawlProgressEvent | CrawlDoneEvent | CrawlErrorEvent) {
  if ("message" in event && event.type !== "crawl-done" && event.type !== "crawl-error") {
    job.events.push(event);
  }
  for (const sub of job.subscribers) sub(event);
}

export function subscribeCrawlJob(
  id: string,
  listener: (event: CrawlProgressEvent | CrawlDoneEvent | CrawlErrorEvent) => void,
): () => void {
  const job = jobs.get(id);
  if (!job) return () => {};

  for (const e of job.events) listener(e);
  if (job.status === "done" && job.sessionId) {
    listener({
      type: "crawl-done",
      sessionId: job.sessionId,
      pageCount: job.pageCount,
      elementCount: job.elementCount,
    });
  } else if (job.status === "error" && job.error) {
    listener({ type: "crawl-error", message: job.error });
  }

  job.subscribers.add(listener);
  return () => job.subscribers.delete(listener);
}

export function completeCrawlJob(
  job: CrawlJob,
  sessionId: string,
  pageCount: number,
  elementCount: number,
) {
  job.status = "done";
  job.sessionId = sessionId;
  job.pageCount = pageCount;
  job.elementCount = elementCount;
  emit(job, { type: "crawl-done", sessionId, pageCount, elementCount });
}

export function failCrawlJob(job: CrawlJob, message: string) {
  job.status = "error";
  job.error = message;
  emit(job, { type: "crawl-error", message });
}

export function startCrawlJob(job: CrawlJob) {
  job.status = "running";
}

export function abortCrawlJob(id: string) {
  const job = jobs.get(id);
  if (job) job.abortController.abort();
}

export { emit as emitCrawlProgress };
