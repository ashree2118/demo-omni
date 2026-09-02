import { crawlSite } from "@/lib/crawl/crawl";
import {
  createCrawlJob,
  startCrawlJob,
  completeCrawlJob,
  failCrawlJob,
  emitCrawlProgress,
} from "@/lib/crawl/jobs";
import { createSession } from "@/lib/session/store";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;

const RequestBodySchema = z.object({
  url: z.string().min(1, "url is required"),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body." },
      { status: 400 },
    );
  }

  const parsed = RequestBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const job = createCrawlJob(parsed.data.url);
  startCrawlJob(job);

  void (async () => {
    try {
      const result = await crawlSite(
        job.url,
        (event) => emitCrawlProgress(job, event),
        job.abortController.signal,
      );
      const elementCount = result.pages.reduce(
        (sum, p) => sum + p.elements.length,
        0,
      );
      const sessionId = createSession(job.url, result);
      completeCrawlJob(job, sessionId, result.pages.length, elementCount);
    } catch (err) {
      failCrawlJob(job, (err as Error).message);
    }
  })();

  return NextResponse.json({ jobId: job.id }, { status: 202 });
}
