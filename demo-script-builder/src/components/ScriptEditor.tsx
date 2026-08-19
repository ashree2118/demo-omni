"use client";

import {
  ActionTypeSchema,
  type DemoStep,
  type DemoScript,
} from "@/types/script";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
} from "lucide-react";

const ACTION_TYPES = ActionTypeSchema.options;

type ScriptEditorProps = {
  script: DemoScript;
  activeStepId: string | null;
  onScriptChange: (script: DemoScript) => void;
  onActiveStepChange: (stepId: string) => void;
};

function renumberSteps(steps: DemoStep[]): DemoStep[] {
  return steps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));
}

function createEmptyStep(stepNumber: number): DemoStep {
  return {
    id: crypto.randomUUID(),
    stepNumber,
    title: "New Step",
    actionType: "click",
    targetSelectorOrUrl: "",
    agentNarration: "",
    expectedOutcome: "",
    anticipatedQnA: [],
  };
}

const inputClassName =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600 dark:focus:border-zinc-500 dark:focus:ring-zinc-700";

export function ScriptEditor({
  script,
  activeStepId,
  onScriptChange,
  onActiveStepChange,
}: ScriptEditorProps) {
  function updateSteps(nextSteps: DemoStep[]) {
    onScriptChange({
      ...script,
      steps: renumberSteps(nextSteps),
    });
  }

  function updateStep(stepId: string, patch: Partial<DemoStep>) {
    updateSteps(
      script.steps.map((step) =>
        step.id === stepId ? { ...step, ...patch } : step,
      ),
    );
  }

  function handleAddStep() {
    const nextStep = createEmptyStep(script.steps.length + 1);
    const nextSteps = [...script.steps, nextStep];
    onScriptChange({ ...script, steps: nextSteps });
    onActiveStepChange(nextStep.id);
  }

  function handleDeleteStep(stepId: string) {
    const index = script.steps.findIndex((step) => step.id === stepId);
    if (index === -1) return;

    const nextSteps = script.steps.filter((step) => step.id !== stepId);
    updateSteps(nextSteps);

    if (activeStepId === stepId && nextSteps.length > 0) {
      const nextActive = nextSteps[Math.min(index, nextSteps.length - 1)];
      onActiveStepChange(nextActive.id);
    }
  }

  function handleMoveStep(stepId: string, direction: "up" | "down") {
    const index = script.steps.findIndex((step) => step.id === stepId);
    if (index === -1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= script.steps.length) return;

    const nextSteps = [...script.steps];
    [nextSteps[index], nextSteps[targetIndex]] = [
      nextSteps[targetIndex],
      nextSteps[index],
    ];
    updateSteps(nextSteps);
  }

  return (
    <section className="flex h-full min-h-0 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Script Editor
        </h2>
        <button
          type="button"
          onClick={handleAddStep}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Step
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {script.steps.length === 0 ? (
          <div className="flex h-full min-h-48 items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 text-center dark:border-zinc-700 dark:bg-zinc-900/50">
            <div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No steps yet
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Add a step to start building your demo script.
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {script.steps.map((step, index) => {
              const isActive = step.id === activeStepId;

              return (
                <li key={step.id}>
                  <article
                    onClick={() => onActiveStepChange(step.id)}
                    className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                      isActive
                        ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900/10 dark:border-zinc-100 dark:bg-zinc-900 dark:ring-zinc-100/10"
                        : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Step {step.stepNumber}
                        </p>
                      </div>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleMoveStep(step.id, "up")}
                          disabled={index === 0}
                          aria-label="Move step up"
                          className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStep(step.id, "down")}
                          disabled={index === script.steps.length - 1}
                          aria-label="Move step down"
                          className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStep(step.id)}
                          aria-label="Delete step"
                          className="rounded-md p-1.5 text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div
                      className="space-y-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div>
                        <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          Title
                        </label>
                        <input
                          type="text"
                          value={step.title}
                          onChange={(event) =>
                            updateStep(step.id, { title: event.target.value })
                          }
                          className={inputClassName}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          Action type
                        </label>
                        <select
                          value={step.actionType}
                          onChange={(event) =>
                            updateStep(step.id, {
                              actionType: event.target
                                .value as DemoStep["actionType"],
                            })
                          }
                          className={inputClassName}
                        >
                          {ACTION_TYPES.map((actionType) => (
                            <option key={actionType} value={actionType}>
                              {actionType}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          {step.actionType === "navigate"
                            ? "URL"
                            : "CSS selector"}
                        </label>
                        <input
                          type="text"
                          value={step.targetSelectorOrUrl}
                          onChange={(event) =>
                            updateStep(step.id, {
                              targetSelectorOrUrl: event.target.value,
                            })
                          }
                          placeholder={
                            step.actionType === "navigate"
                              ? "https://app.example.com/dashboard"
                              : "#submit-button"
                          }
                          className={`${inputClassName} font-mono text-xs`}
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          Agent narration
                        </label>
                        <textarea
                          value={step.agentNarration}
                          onChange={(event) =>
                            updateStep(step.id, {
                              agentNarration: event.target.value,
                            })
                          }
                          rows={3}
                          className={`${inputClassName} resize-y`}
                        />
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
