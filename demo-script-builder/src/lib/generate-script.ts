import { DemoScriptSchema, type DemoScript } from "@/types/script";
import Groq, { APIError } from "groq-sdk";

const GROQ_MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";
const MAX_DOC_CHARS = 6000;
const MAX_OUTPUT_TOKENS = 3500;

const SYSTEM_PROMPT = `You write browser demo scripts. Return ONLY valid JSON (no markdown) matching this shape:
{"id":"string","title":"string","product":"string","estimatedDurationSeconds":number,"overview":"string","steps":[{"stepNumber":number,"title":"string","actionType":"navigate"|"click"|"fill"|"hover"|"wait","targetSelectorOrUrl":"string","agentNarration":"string","expectedOutcome":"string","anticipatedQnA":[{"question":"string","suggestedAnswer":"string"}]}]}

Rules: 5-6 steps max. Short narration (1 sentence). 1 Q&A per step. URL for navigate, CSS selector otherwise.`;

function buildUserPrompt(docText: string, duration?: number): string {
  const truncated =
    docText.length > MAX_DOC_CHARS
      ? `${docText.slice(0, MAX_DOC_CHARS)}\n...[truncated]`
      : docText;

  const durationNote = duration
    ? `Target duration: ~${duration}s.`
    : "Pick a realistic duration for 5-6 steps.";

  return `${durationNote}\n\nDocumentation:\n${truncated}`;
}

function extractJsonFromText(text: string): unknown {
  const trimmed = text.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    // continue
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    return JSON.parse(fenced[1].trim());
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1));
  }

  throw new Error("Model returned invalid JSON.");
}

function parseModelPayload(rawJson: unknown): DemoScript {
  const validated = DemoScriptSchema.safeParse(rawJson);
  if (!validated.success) {
    throw new Error("Model response failed validation.");
  }
  return validated.data;
}

function groqErrorMessage(error: APIError): string {
  const body = error.error as {
    error?: { code?: string; message?: string; failed_generation?: string };
  };
  const code = body?.error?.code;
  const message = body?.error?.message ?? error.message;

  if (code === "rate_limit_exceeded") {
    return "Groq rate limit hit. Wait a moment and try again, or use shorter documentation.";
  }

  const failedGeneration = body?.error?.failed_generation;
  if (failedGeneration) {
    try {
      return ""; // signal caller to try parsing failed_generation
    } catch {
      // fall through
    }
  }

  if (code === "json_validate_failed") {
    return "AI returned malformed JSON. Please try again.";
  }

  return message;
}

export async function generateScriptFromDoc(
  docText: string,
  duration?: number,
): Promise<DemoScript> {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Server configuration error: GROQ_API_KEY is not set.");
  }

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  try {
    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(docText, duration) },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("Model returned an empty response.");
    }

    return parseModelPayload(extractJsonFromText(content));
  } catch (error) {
    if (error instanceof APIError) {
      const body = error.error as {
        error?: { failed_generation?: string };
      };
      const failedGeneration = body?.error?.failed_generation;
      if (failedGeneration) {
        try {
          return parseModelPayload(extractJsonFromText(failedGeneration));
        } catch {
          // fall through
        }
      }

      const message = groqErrorMessage(error);
      throw new Error(message || "Groq API request failed.");
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error("Failed to generate script.");
  }
}
