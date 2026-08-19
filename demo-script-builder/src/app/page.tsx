"use client";

import { DocInputModal } from "@/components/DocInputModal";
import { Header } from "@/components/Header";
import { ScriptEditor } from "@/components/ScriptEditor";
import { ScriptPreview } from "@/components/ScriptPreview";
import { DemoScriptSchema, type DemoScript } from "@/types/script";
import { useState } from "react";

export default function Home() {
  const [script, setScript] = useState<DemoScript | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeStepId = script?.steps[activeStepIndex]?.id ?? null;

  function handleActiveStepChange(stepId: string) {
    if (!script) return;
    const index = script.steps.findIndex((step) => step.id === stepId);
    if (index >= 0) setActiveStepIndex(index);
  }

  function handleScriptChange(updatedScript: DemoScript) {
    setScript(updatedScript);
    if (activeStepIndex >= updatedScript.steps.length) {
      setActiveStepIndex(Math.max(0, updatedScript.steps.length - 1));
    }
  }

  async function handleGenerate(docText: string) {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docText }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Failed to generate script.";
        throw new Error(message);
      }
      setScript(DemoScriptSchema.parse(data));
      setActiveStepIndex(0);
      setIsModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate script.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      <Header script={script} onNewScript={() => setIsModalOpen(true)} />

      {isModalOpen && (
        <DocInputModal
          isLoading={isLoading}
          error={error}
          onClose={() => {
            if (!isLoading) {
              setIsModalOpen(false);
              setError(null);
            }
          }}
          onGenerate={handleGenerate}
        />
      )}

      <main className="flex flex-1 flex-col">
        {script ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
            <ScriptEditor
              script={script}
              activeStepId={activeStepId}
              onScriptChange={handleScriptChange}
              onActiveStepChange={handleActiveStepChange}
            />
            <ScriptPreview
              steps={script.steps}
              activeStepId={activeStepId}
              onActiveStepChange={handleActiveStepChange}
            />
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8">
            <div className="max-w-md text-center">
              <p className="text-4xl">📄</p>
              <h2 className="mt-5 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                No demo script loaded
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Paste product documentation to generate a sequential browser demo.
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
              >
                Generate Script
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
