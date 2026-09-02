import { subscribeRunJob } from "@/lib/run/jobs";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

      const beat = setInterval(
        () => controller.enqueue(encoder.encode(": ping\n\n")),
        15_000,
      );

      const unsubscribe = subscribeRunJob(id, (event) => {
        send(event);
        if (event.type === "run-done") {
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
