import { z } from "zod";
import { newId } from "@/lib/id";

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

export const LocatorDescriptorSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("testId"), value: z.string() }),
  z.object({
    kind: z.literal("role"),
    role: z.string(),
    name: z.string(),
    within: z.enum(["dialog", "form"]).optional(),
    nth: z.number().optional(),
  }),
  z.object({ kind: z.literal("label"), value: z.string() }),
  z.object({ kind: z.literal("placeholder"), value: z.string() }),
  z.object({ kind: z.literal("text"), value: z.string() }),
  z.object({ kind: z.literal("css"), value: z.string() }),
]);

export const VerificationSchema = z.object({
  status: z.enum(["verified", "ambiguous", "missing"]),
  checkedAt: z.string(),
  matchCount: z.number(),
  note: z.string().optional(),
  source: z.enum(["snapshot", "live"]).optional(),
});

export const AssertionSchema = z.object({
  kind: z.enum(["visible", "hidden", "urlContains", "textPresent", "none"]),
  ref: z.string().nullable().optional(),
  value: z.string().nullable().optional(),
});

export const ExpectedOutcomeSchema = z.object({
  text: z.string(),
  assert: AssertionSchema.default({ kind: "none" }),
});

export const GeneratedStepSchema = z
  .object({
    stepNumber: z.number(),
    title: z.string(),
    actionType: ActionTypeSchema,
    elementRef: z.string().nullable().default(null),
    url: z.string().nullable().default(null),
    value: z.string().nullable().default(null),
    agentNarration: z.string(),
    expectedOutcome: ExpectedOutcomeSchema,
    anticipatedQnA: z.array(AnticipatedQnASchema).default([]),
  })
  .superRefine((step, ctx) => {
    if (step.actionType === "navigate" && !step.url)
      ctx.addIssue({
        code: "custom",
        message: "navigate steps require a url",
      });
    if (step.actionType !== "navigate" && !step.elementRef)
      ctx.addIssue({
        code: "custom",
        message: "non-navigate steps require an elementRef",
      });
    if (step.actionType === "fill" && !step.value)
      ctx.addIssue({
        code: "custom",
        message: "fill steps require a value",
      });
  });

export const GeneratedScriptSchema = z.object({
  title: z.string(),
  product: z.string(),
  estimatedDurationSeconds: z.number(),
  overview: z.string(),
  steps: z.array(GeneratedStepSchema).min(1),
});

export const DemoStepSchema = z.object({
  id: z.string().default(() => newId()),
  stepNumber: z.number(),
  title: z.string(),
  actionType: ActionTypeSchema,
  locator: LocatorDescriptorSchema.nullable(),
  assertLocator: LocatorDescriptorSchema.nullable().default(null),
  url: z.string().nullable().default(null),
  value: z.string().nullable().default(null),
  stability: z.number().default(0),
  verification: VerificationSchema,
  agentNarration: z.string(),
  expectedOutcome: ExpectedOutcomeSchema,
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

export type LocatorDescriptor = z.infer<typeof LocatorDescriptorSchema>;
export type Verification = z.infer<typeof VerificationSchema>;
export type Assertion = z.infer<typeof AssertionSchema>;
export type ExpectedOutcome = z.infer<typeof ExpectedOutcomeSchema>;
export type GeneratedStep = z.infer<typeof GeneratedStepSchema>;
export type GeneratedScript = z.infer<typeof GeneratedScriptSchema>;
export type DemoStep = z.infer<typeof DemoStepSchema>;
export type DemoScript = z.infer<typeof DemoScriptSchema>;
