import { getCrawlJob, subscribeCrawlJob } from "@/lib/crawl/jobs";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!getCrawlJob(id)) {
    return new Response(
      `data: ${JSON.stringify({ type: "crawl-error", message: "Job not found." })}\n\n`,
      {
        status: 404,
        headers: { "Content-Type": "text/event-stream" },
      },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

      const beat = setInterval(
        () => controller.enqueue(encoder.encode(": ping\n\n")),
        15_000,
      );

      const unsubscribe = subscribeCrawlJob(id, (event) => {
        send(event);
        if (event.type === "crawl-done" || event.type === "crawl-error") {
          clearInterval(beat);
          unsubscribe();
          controller.close();
        }
      });

      req.signal.addEventListener("abort", () => {
        clearInterval(beat);
        unsubscribe();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
