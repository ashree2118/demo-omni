"use client";

import type { DemoStep } from "@/types/script";
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  MessageCircle,
  MousePointer2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useState } from "react";

type ScriptPreviewProps = {
  steps: DemoStep[];
  activeStepId: string | null;
  onActiveStepChange: (stepId: string) => void;
};

const ACTION_BADGE_STYLES: Record<DemoStep["actionType"], string> = {
  navigate: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  click: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  fill: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  hover: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
  wait: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

function getDisplayUrl(steps: DemoStep[], activeIndex: number): string {
  for (let index = activeIndex; index >= 0; index -= 1) {
    const step = steps[index];
    if (step.actionType === "navigate" && step.targetSelectorOrUrl) {
      try {
        return new URL(step.targetSelectorOrUrl).hostname;
      } catch {
        return step.targetSelectorOrUrl;
      }
    }
  }

  return "demo.app";
}

export function ScriptPreview({
  steps,
  activeStepId,
  onActiveStepChange,
}: ScriptPreviewProps) {
  const [simulateVoice, setSimulateVoice] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);

  const activeIndex = steps.findIndex((step) => step.id === activeStepId);
  const activeStep = activeIndex >= 0 ? steps[activeIndex] : null;
  const totalSteps = steps.length;

  useEffect(() => {
    setExpandedQuestion(null);
  }, [activeStepId]);

  useEffect(() => {
    if (!simulateVoice || !activeStep?.agentNarration.trim()) {
      window.speechSynthesis.cancel();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      activeStep.agentNarration.trim(),
    );
    utterance.rate = 1;
    utterance.pitch = 1;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [simulateVoice, activeStep?.id, activeStep?.agentNarration]);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  function goToStep(index: number) {
    const step = steps[index];
    if (step) {
      onActiveStepChange(step.id);
    }
  }

  function handlePrevious() {
    if (activeIndex > 0) {
      goToStep(activeIndex - 1);
    }
  }

  function handleNext() {
    if (activeIndex < totalSteps - 1) {
      goToStep(activeIndex + 1);
    }
  }

  if (!activeStep) {
    return (
      <section className="flex h-full min-h-0 flex-col bg-zinc-50 dark:bg-zinc-900/40">
        <div className="flex flex-1 items-center justify-center p-8 text-center">
          <div>
            <MessageCircle className="mx-auto h-10 w-10 text-zinc-400" />
            <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Select a step to preview
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              The live preview, narration, and Q&amp;A will appear here.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const displayHost = getDisplayUrl(steps, activeIndex);
  const isNavigate = activeStep.actionType === "navigate";
  const targetLabel = isNavigate ? "URL" : "Selector";

  return (
    <section className="flex h-full min-h-0 flex-col bg-zinc-50 dark:bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={activeIndex <= 0}
            aria-label="Previous step"
            className="rounded-lg border border-zinc-300 p-2 text-zinc-600 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={activeIndex >= totalSteps - 1}
            aria-label="Next step"
            className="rounded-lg border border-zinc-300 p-2 text-zinc-600 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Step {activeIndex + 1} of {totalSteps}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSimulateVoice((current) => !current)}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            simulateVoice
              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
              : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          }`}
        >
          {simulateVoice ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Simulate Voice
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm dark:border-zinc-700 dark:bg-zinc-950">
            <div className="flex items-center gap-2 border-b border-zinc-200 bg-zinc-100 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <div className="ml-2 flex min-w-0 flex-1 items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-400">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{displayHost}</span>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${ACTION_BADGE_STYLES[activeStep.actionType]}`}
                >
                  {activeStep.actionType}
                </span>
                <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  {activeStep.title}
                </span>
              </div>

              <div className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-900/60">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {targetLabel}
                </p>
                <p className="mt-1 break-all font-mono text-sm text-zinc-800 dark:text-zinc-200">
                  {activeStep.targetSelectorOrUrl || (
                    <span className="text-zinc-400 dark:text-zinc-500">
                      No target specified
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <MousePointer2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Expected outcome
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {activeStep.expectedOutcome || (
                      <span className="text-zinc-400 dark:text-zinc-500">
                        No expected outcome defined.
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 transition-colors ${
              simulateVoice
                ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30"
                : "border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950"
            }`}
          >
            <div className="mb-2 flex items-center gap-2">
              <MessageCircle
                className={`h-4 w-4 ${
                  simulateVoice
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-zinc-400"
                }`}
              />
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Agent speech
              </p>
              {simulateVoice && (
                <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                  Speaking
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-100">
              {activeStep.agentNarration || (
                <span className="text-zinc-400 dark:text-zinc-500">
                  No narration for this step.
                </span>
              )}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-950">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Anticipated Q&amp;A
            </h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Click a question to reveal the suggested answer.
            </p>

            {activeStep.anticipatedQnA.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-400 dark:text-zinc-500">
                No anticipated questions for this step.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {activeStep.anticipatedQnA.map((qna, index) => {
                  const questionKey = `${activeStep.id}-${index}`;
                  const isExpanded = expandedQuestion === questionKey;

                  return (
                    <li key={questionKey}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedQuestion(
                            isExpanded ? null : questionKey,
                          )
                        }
                        className={`w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                          isExpanded
                            ? "border-zinc-900 bg-zinc-50 dark:border-zinc-100 dark:bg-zinc-900"
                            : "border-zinc-200 bg-zinc-50 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700"
                        }`}
                      >
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {qna.question}
                        </span>
                        {isExpanded && (
                          <p className="mt-2 border-t border-zinc-200 pt-2 text-sm leading-relaxed text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
                            {qna.suggestedAnswer}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
