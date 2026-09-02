import { generateScript } from "@/lib/llm/generate";
import { resolveGeneratedScript } from "@/lib/llm/resolve";
import { getSession, setScript } from "@/lib/session/store";
import { DemoScriptSchema } from "@/types/script";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 120;

const RequestBodySchema = z.object({
  sessionId: z.string().min(1, "sessionId is required"),
  docText: z.string().optional(),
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
  if (!session) {
    return NextResponse.json({ error: "Session not found or expired." }, { status: 404 });
  }

  try {
    const generated = await generateScript(session.crawl.pages, parsed.data.docText);
    const script = await resolveGeneratedScript(generated, session.crawl);
    setScript(parsed.data.sessionId, script);
    return NextResponse.json(DemoScriptSchema.parse(script), { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "An unexpected error occurred.";
    const status = message.includes("GROQ_API_KEY")
      ? 500
      : message.includes("rate limit")
        ? 429
        : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
