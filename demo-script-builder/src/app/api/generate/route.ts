import { DemoScriptSchema } from "@/types/script";
import { generateScriptFromDoc } from "@/lib/generate-script";
import { NextResponse } from "next/server";
import { z } from "zod";

const RequestBodySchema = z.object({
  docText: z.string().min(1, "docText is required and must be non-empty"),
  duration: z.number().positive().optional(),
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

  const parsedBody = RequestBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        error: "Invalid request body.",
        details: parsedBody.error.flatten(),
      },
      { status: 400 },
    );
  }

  const { docText, duration } = parsedBody.data;

  try {
    const script = await generateScriptFromDoc(docText, duration);
    return NextResponse.json(script, { status: 200 });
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
