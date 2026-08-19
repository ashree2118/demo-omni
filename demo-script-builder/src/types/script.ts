import { z } from "zod";

export const ActionTypeSchema = z.enum([
  "navigate",
  "click",
  "fill",
  "hover",
  "wait",
]);

export const AnticipatedQnASchema = z.object({
  question: z.string(),
  suggestedAnswer: z.string(),
});

export const DemoStepSchema = z.object({
  id: z.string().default(() => crypto.randomUUID()),
  stepNumber: z.number(),
  title: z.string(),
  actionType: ActionTypeSchema,
  targetSelectorOrUrl: z.string(),
  agentNarration: z.string(),
  expectedOutcome: z.string(),
  anticipatedQnA: z.array(AnticipatedQnASchema),
});

export const DemoScriptSchema = z.object({
  id: z.string(),
  title: z.string(),
  product: z.string(),
  estimatedDurationSeconds: z.number(),
  overview: z.string(),
  steps: z.array(DemoStepSchema),
});

export type DemoStep = z.infer<typeof DemoStepSchema>;
export type DemoScript = z.infer<typeof DemoScriptSchema>;
