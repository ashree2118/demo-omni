"use client";

import { buildCatalogLocators } from "@/lib/locator/build";
import { describeLocator } from "@/lib/locator/describe";
import type { RawElement } from "@/types/catalog";
import {
  ActionTypeSchema,
  type DemoStep,
  type DemoScript,
  type LocatorDescriptor,
  type Verification,
} from "@/types/script";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";

const ACTION_TYPES = ActionTypeSchema.options;

type ScriptEditorProps = {
  script: DemoScript;
  catalog: RawElement[];
  activeStepId: string | null;
  liveVerification?: Record<number, Verification>;
  onScriptChange: (script: DemoScript) => void;
  onActiveStepChange: (stepId: string) => void;
};

function renumberSteps(steps: DemoStep[]): DemoStep[] {
  return steps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));
}

const defaultVerification: Verification = {
  status: "missing",
  checkedAt: new Date().toISOString(),
  matchCount: 0,
  note: "Not verified.",
};

function createEmptyStep(stepNumber: number): DemoStep {
  return {
    id: crypto.randomUUID(),
    stepNumber,
    title: "New Step",
    actionType: "click",
    locator: null,
    assertLocator: null,
    url: null,
    value: null,
    stability: 0,
    verification: defaultVerification,
    agentNarration: "",
    expectedOutcome: { text: "", assert: { kind: "none" } },
    anticipatedQnA: [],
  };
}

const inputClassName =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-600 dark:focus:border-zinc-500 dark:focus:ring-zinc-700";

function formatSnapshotAge(checkedAt: string): string {
  const mins = Math.round(
    (Date.now() - new Date(checkedAt).getTime()) / 60000,
  );
  if (mins < 1) return "just now";
  return `${mins}m ago`;
}

function VerificationBadge({
  snapshot,
  live,
}: {
  snapshot: Verification;
  live?: Verification;
}) {
  const display = live ?? snapshot;
  const styles = {
    verified:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    ambiguous:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    missing: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  };

  let label: string;
  if (display.status === "verified") {
    label = live
      ? "verified (live)"
      : `verified (snapshot, ${formatSnapshotAge(snapshot.checkedAt)})`;
  } else if (display.status === "ambiguous") {
    label = `ambiguous (${display.matchCount} matches)`;
  } else {
    label = "not found";
  }

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${styles[display.status]}`}
      title={display.note ?? snapshot.note}
    >
      {label}
    </span>
  );
}

type RegroundPickerProps = {
  catalog: RawElement[];
  onSelect: (locator: LocatorDescriptor, stability: number, ref: string) => void;
  onClose: () => void;
};

function RegroundPicker({ catalog, onSelect, onClose }: RegroundPickerProps) {
  const [filter, setFilter] = useState("");

  const filtered = catalog.filter((el) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return (
      el.ref.toLowerCase().includes(q) ||
      el.name.toLowerCase().includes(q) ||
      el.page.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/60 p-4">
      <div className="flex max-h-[70vh] w-full max-w-lg flex-col rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <h3 className="text-sm font-semibold text-zinc-100">Re-ground element</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="border-b border-zinc-800 px-4 py-2">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by name, ref, or page…"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
          />
        </div>
        <ul className="flex-1 overflow-y-auto p-2">
          {buildCatalogLocators(filtered.slice(0, 80)).map(({ el, locator, stability }) => (
            <li key={el.ref}>
              <button
                type="button"
                onClick={() => onSelect(locator, stability, el.ref)}
                className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-800"
              >
                <span className="font-mono text-xs text-zinc-500">{el.ref}</span>
                <p className="text-zinc-200">{describeLocator(locator)}</p>
                <p className="text-xs text-zinc-500">
                  {el.page}
                  {el.disabled ? " · disabled" : ""}
                  {el.inDialog ? " · in-dialog" : ""}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ScriptEditor({
  script,
  catalog,
  activeStepId,
  liveVerification = {},
  onScriptChange,
  onActiveStepChange,
}: ScriptEditorProps) {
  const [regroundStepId, setRegroundStepId] = useState<string | null>(null);

  const sortedStepIds = [...script.steps]
    .filter((s) => s.stability < 0.5 && s.actionType !== "navigate")
    .map((s) => s.id);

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

  function handleReground(
    stepId: string,
    locator: LocatorDescriptor,
    stability: number,
  ) {
    updateStep(stepId, {
      locator,
      stability,
      verification: {
        status: "verified",
        checkedAt: new Date().toISOString(),
        matchCount: 1,
        note: "Manually re-grounded.",
      },
    });
    setRegroundStepId(null);
  }

  return (
    <section className="flex h-full min-h-0 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      {regroundStepId && (
        <RegroundPicker
          catalog={catalog}
          onSelect={(locator, stability) =>
            handleReground(regroundStepId, locator, stability)
          }
          onClose={() => setRegroundStepId(null)}
        />
      )}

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
              const isFragile = sortedStepIds.includes(step.id);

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
                      <div className="flex min-w-0 items-center gap-2">
                        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Step {step.stepNumber}
                        </p>
                        {isFragile && (
                          <AlertTriangle
                            className="h-3.5 w-3.5 text-amber-500"
                            aria-label="Fragile locator"
                          />
                        )}
                        {step.actionType !== "navigate" && (
                          <VerificationBadge
                            snapshot={step.verification}
                            live={liveVerification[step.stepNumber]}
                          />
                        )}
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

                      {step.actionType === "navigate" ? (
                        <div>
                          <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            URL
                          </label>
                          <input
                            type="text"
                            value={step.url ?? ""}
                            onChange={(event) =>
                              updateStep(step.id, { url: event.target.value })
                            }
                            placeholder="https://app.example.com/dashboard"
                            className={`${inputClassName} font-mono text-xs`}
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            Locator
                          </label>
                          <div className="flex items-center gap-2">
                            <span className="flex-1 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                              {step.locator
                                ? describeLocator(step.locator)
                                : "No locator"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setRegroundStepId(step.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Re-ground
                            </button>
                          </div>
                        </div>
                      )}

                      {step.actionType === "fill" && (
                        <div>
                          <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            Value
                          </label>
                          <input
                            type="text"
                            value={step.value ?? ""}
                            onChange={(event) =>
                              updateStep(step.id, { value: event.target.value })
                            }
                            className={inputClassName}
                          />
                        </div>
                      )}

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

                      <div>
                        <label className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          Expected outcome
                        </label>
                        <textarea
                          value={step.expectedOutcome.text}
                          onChange={(event) =>
                            updateStep(step.id, {
                              expectedOutcome: {
                                ...step.expectedOutcome,
                                text: event.target.value,
                              },
                            })
                          }
                          rows={2}
                          className={`${inputClassName} resize-y`}
                        />
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            Anticipated Q&amp;A
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateStep(step.id, {
                                anticipatedQnA: [
                                  ...step.anticipatedQnA,
                                  { question: "", suggestedAnswer: "" },
                                ],
                              })
                            }
                            className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                          >
                            + Add Q&amp;A
                          </button>
                        </div>
                        {step.anticipatedQnA.map((qna, qIndex) => (
                          <div
                            key={qIndex}
                            className="mb-2 space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
                          >
                            <input
                              type="text"
                              value={qna.question}
                              onChange={(event) => {
                                const next = [...step.anticipatedQnA];
                                next[qIndex] = {
                                  ...qna,
                                  question: event.target.value,
                                };
                                updateStep(step.id, { anticipatedQnA: next });
                              }}
                              placeholder="Question"
                              className={inputClassName}
                            />
                            <textarea
                              value={qna.suggestedAnswer}
                              onChange={(event) => {
                                const next = [...step.anticipatedQnA];
                                next[qIndex] = {
                                  ...qna,
                                  suggestedAnswer: event.target.value,
                                };
                                updateStep(step.id, { anticipatedQnA: next });
                              }}
                              placeholder="Suggested answer"
                              rows={2}
                              className={`${inputClassName} resize-y`}
                            />
                          </div>
                        ))}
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
