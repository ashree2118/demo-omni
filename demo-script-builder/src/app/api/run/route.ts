import {
  createRunJob,
  emitRunEvent,
  failRunJob,
  startRunJob,
} from "@/lib/run/jobs";
import { runQueue } from "@/lib/run/queue";
import { runScript } from "@/lib/run/runner";
import { getSession } from "@/lib/session/store";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;

const RequestBodySchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  stopOnError: z.boolean().optional(),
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

  const session = getSession(parsed.data.sessionId);
  if (!session?.script) {
    return NextResponse.json(
      { error: "Session not found or script not generated." },
      { status: 404 },
    );
  }

  const job = createRunJob(parsed.data.sessionId);
  startRunJob(job);

  void runQueue.add(async () => {
    try {
      await runScript(
        session.script!,
        session.startUrl,
        (event) => emitRunEvent(job, event),
        {
          stopOnError: parsed.data.stopOnError ?? true,
          signal: job.abortController.signal,
        },
      );
    } catch (err) {
      failRunJob(job, (err as Error).message);
      emitRunEvent(job, {
        type: "run-done",
        ok: false,
      });
    }
  });

  return NextResponse.json({ runId: job.id }, { status: 202 });
}
