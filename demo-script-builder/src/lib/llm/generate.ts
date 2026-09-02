import Groq, { APIError } from "groq-sdk";
import { GeneratedScriptSchema, type GeneratedScript } from "@/types/script";
import { SYSTEM_PROMPT, serializeCatalog } from "./prompt";
import type { PageSnapshot } from "@/types/catalog";

const MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";
const MAX_DOC_CHARS = 4000;

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const candidates = [trimmed];

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1].trim());

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start)
    candidates.push(trimmed.slice(start, end + 1));

  for (const c of candidates) {
    try {
      return JSON.parse(c);
    } catch {
      /* try next */
    }
  }
  throw new Error("The model did not return valid JSON.");
}

export async function generateScript(
  pages: PageSnapshot[],
  docText?: string,
): Promise<GeneratedScript> {
  if (!process.env.GROQ_API_KEY)
    throw new Error("Server configuration error: GROQ_API_KEY is not set.");

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const validRefs = new Set(pages.flatMap((p) => p.elements.map((e) => e.ref)));
  const catalog = serializeCatalog(pages);
  const docs = docText
    ? `\n\nDOCUMENTATION:\n${docText.slice(0, MAX_DOC_CHARS)}`
    : "";
  const userPrompt = `SITE: ${pages[0]?.url}\n\nCATALOG:\n${catalog}${docs}`;

  const messages: Array<{
    role: "system" | "user" | "assistant";
    content: string;
  }> = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userPrompt },
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    let content: string;
    try {
      const completion = await groq.chat.completions.create({
        model: MODEL,
        max_tokens: 3500,
        response_format: { type: "json_object" },
        messages,
      });
      content = completion.choices[0]?.message?.content ?? "";
      if (!content) throw new Error("The model returned an empty response.");
    } catch (err) {
      if (err instanceof APIError) {
        const body = err.error as {
          error?: { code?: string; failed_generation?: string };
        };
        if (body?.error?.code === "rate_limit_exceeded") {
          throw new Error("Groq rate limit hit. Wait a moment and try again.");
        }
        content = body?.error?.failed_generation ?? "";
        if (!content) throw new Error(err.message);
      } else {
        throw err;
      }
    }

    let problems: string[] = [];
    try {
      const parsed = GeneratedScriptSchema.safeParse(extractJson(content));
      if (!parsed.success) {
        problems = parsed.error.issues.map(
          (i) => `${i.path.join(".")}: ${i.message}`,
        );
      } else {
        const bad = parsed.data.steps
          .filter((s) => s.elementRef && !validRefs.has(s.elementRef))
          .map(
            (s) =>
              `step ${s.stepNumber}: unknown elementRef "${s.elementRef}"`,
          );
        if (bad.length === 0) return parsed.data;
        problems = bad;
      }
    } catch (err) {
      problems = [(err as Error).message];
    }

    if (attempt === 1) {
      throw new Error(
        `The model could not produce a valid script: ${problems.slice(0, 3).join("; ")}`,
      );
    }

    messages.push({ role: "assistant", content });
    messages.push({
      role: "user",
      content: `Your response had these problems:\n${problems.join("\n")}\n\nReturn corrected JSON only. Every elementRef must come from the CATALOG above.`,
    });
  }

  throw new Error("The model could not produce a valid script.");
}
