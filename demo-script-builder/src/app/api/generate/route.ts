import { DemoScriptSchema } from "@/types/script";
import Groq, { APIError } from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const RequestBodySchema = z.object({
  docText: z.string().min(1, "docText is required and must be non-empty"),
  duration: z.number().positive().optional(),
});

const SYSTEM_PROMPT = `You are an expert Omnisavant sales demo script writer. Convert product documentation into a structured live browser demo script.

Return a single JSON object with this exact shape:
{
  "id": "string (unique script identifier)",
  "title": "string (demo title)",
  "product": "string (product name)",
  "estimatedDurationSeconds": number,
  "overview": "string (brief demo summary for the presenter)",
  "steps": [
    {
      "stepNumber": number (1-based, sequential),
      "title": "string (short step label)",
      "actionType": "navigate" | "click" | "fill" | "hover" | "wait",
      "targetSelectorOrUrl": "string (full URL for navigate, CSS selector otherwise)",
      "agentNarration": "string (natural spoken script the sales agent says to the prospect)",
      "expectedOutcome": "string (what should be visible or happen after this step)",
      "anticipatedQnA": [
        {
          "question": "string (realistic prospect question)",
          "suggestedAnswer": "string (concise, confident answer)"
        }
      ]
    }
  ]
}

Rules:
- Produce sequential browser execution steps a demo agent can follow in order.
- Use actionType "navigate" for page loads (provide a full URL in targetSelectorOrUrl).
- Use realistic CSS selectors for click, fill, hover, and wait actions.
- Write agentNarration as conversational voice-over, not bullet points.
- Include 1-2 anticipatedQnA items per step that a prospect might ask at that moment.
- Derive steps directly from the documentation; do not invent major features not mentioned.
- Output only valid JSON with no markdown or commentary.`;

function buildUserPrompt(docText: string, duration?: number): string {
  const durationInstruction = duration
    ? `Target total demo duration: approximately ${duration} seconds. Set estimatedDurationSeconds close to this value.`
    : "Estimate a realistic estimatedDurationSeconds based on the number and complexity of steps.";

  return `Convert the following product documentation into a demo script.

${durationInstruction}

Documentation:
"""
${docText}
"""`;
}

export async function POST(request: Request) {
  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "Server configuration error: GROQ_API_KEY is not set." },
      { status: 500 },
    );
  }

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
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(docText, duration) },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "Model returned an empty response." },
        { status: 502 },
      );
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(content);
    } catch {
      return NextResponse.json(
        { error: "Model returned invalid JSON." },
        { status: 502 },
      );
    }

    const validated = DemoScriptSchema.safeParse(rawJson);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Model response failed validation.",
          details: validated.error.flatten(),
        },
        { status: 422 },
      );
    }

    return NextResponse.json(validated.data, { status: 200 });
  } catch (error) {
    if (error instanceof APIError) {
      return NextResponse.json(
        {
          error: "Groq API request failed.",
          details: error.message,
        },
        { status: error.status ?? 502 },
      );
    }

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 },
    );
  }
}
