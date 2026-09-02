"use client";

import { Header } from "@/components/Header";
import { ScriptEditor } from "@/components/ScriptEditor";
import {
  ScriptPreview,
  type RunStepResult,
} from "@/components/ScriptPreview";
import {
  UrlInputModal,
  type CrawlProgressItem,
} from "@/components/UrlInputModal";
import type { CrawlResult } from "@/types/catalog";
import { DemoScriptSchema, type DemoScript, type Verification } from "@/types/script";
import { useCallback, useRef, useState } from "react";

export default function Home() {
  const [script, setScript] = useState<DemoScript | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCrawling, setIsCrawling] = useState(false);
  const [crawlComplete, setCrawlComplete] = useState(false);
  const [crawlProgress, setCrawlProgress] = useState<CrawlProgressItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startUrl, setStartUrl] = useState<string | null>(null);
  const [crawlResult, setCrawlResult] = useState<CrawlResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [stopOnError, setStopOnError] = useState(true);
  const [runFrames, setRunFrames] = useState<Record<number, string>>({});
  const [runResults, setRunResults] = useState<Record<number, RunStepResult>>(
    {},
  );
  const [liveVerification, setLiveVerification] = useState<
    Record<number, Verification>
  >({});

  const crawlEventSourceRef = useRef<EventSource | null>(null);
  const runEventSourceRef = useRef<EventSource | null>(null);

  const activeStepId = script?.steps[activeStepIndex]?.id ?? null;

  const catalog =
    crawlResult?.pages.flatMap((p) => p.elements) ?? [];

  const crawlScreenshots: Record<string, string> = {};
  if (crawlResult) {
    for (const page of crawlResult.pages) {
      if (page.screenshot) crawlScreenshots[page.path] = page.screenshot;
    }
  }

  function handleActiveStepChange(stepId: string) {
    if (!script) return;
    const index = script.steps.findIndex((step) => step.id === stepId);
    if (index >= 0) setActiveStepIndex(index);
  }

  function handleScriptChange(updatedScript: DemoScript) {
    const activeId = script?.steps[activeStepIndex]?.id;
    setScript(updatedScript);
    if (activeId) {
      const newIndex = updatedScript.steps.findIndex((s) => s.id === activeId);
      if (newIndex >= 0) setActiveStepIndex(newIndex);
    } else if (activeStepIndex >= updatedScript.steps.length) {
      setActiveStepIndex(Math.max(0, updatedScript.steps.length - 1));
    }
  }

  function closeCrawlStream() {
    crawlEventSourceRef.current?.close();
    crawlEventSourceRef.current = null;
  }

  function closeRunStream() {
    runEventSourceRef.current?.close();
    runEventSourceRef.current = null;
  }

  function resetModalState(keepSession = false) {
    closeCrawlStream();
    setCrawlProgress([]);
    setCrawlComplete(false);
    setIsCrawling(false);
    setError(null);
    if (!keepSession) setSessionId(null);
  }

  async function handleCrawl(url: string) {
    setIsCrawling(true);
    setCrawlComplete(false);
    setCrawlProgress([]);
    setError(null);
    setStartUrl(url);

    try {
      const response = await fetch("/api/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Failed to start crawl.";
        throw new Error(message);
      }

      const jobId =
        typeof data === "object" &&
        data !== null &&
        "jobId" in data &&
        typeof data.jobId === "string"
          ? data.jobId
          : null;
      if (!jobId) throw new Error("No job ID returned.");

      closeCrawlStream();
      const es = new EventSource(`/api/crawl/${jobId}/events`);
      crawlEventSourceRef.current = es;

      es.onmessage = (event) => {
        const parsed: unknown = JSON.parse(event.data);
        if (typeof parsed !== "object" || parsed === null) return;

        if ("type" in parsed && parsed.type === "crawl-done") {
          const done = parsed as unknown as {
            sessionId: string;
            pageCount: number;
            elementCount: number;
          };
          setSessionId(done.sessionId);
          setCrawlComplete(true);
          setIsCrawling(false);
          setCrawlProgress((prev) => [
            ...prev,
            {
              type: "crawl-done",
              message: `Done — ${done.pageCount} pages, ${done.elementCount} elements`,
            },
          ]);
          closeCrawlStream();
        } else if ("type" in parsed && parsed.type === "crawl-error") {
          const err = parsed as unknown as { message: string };
          setError(err.message);
          setIsCrawling(false);
          closeCrawlStream();
        } else if ("message" in parsed && typeof parsed.message === "string") {
          setCrawlProgress((prev) => [
            ...prev,
            {
              type: "progress",
              message: parsed.message as string,
            },
          ]);
        }
      };

      es.onerror = () => {
        if (!crawlComplete) {
          setError("Crawl connection lost.");
          setIsCrawling(false);
        }
        closeCrawlStream();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to crawl site.");
      setIsCrawling(false);
    }
  }

  async function handleGenerate(docText?: string) {
    if (!sessionId) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, docText }),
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
      const parsedScript = DemoScriptSchema.parse(data);
      setScript(parsedScript);
      setActiveStepIndex(0);

      const sessionRes = await fetch(`/api/session/${sessionId}`);
      if (sessionRes.ok) {
        const sessionData: unknown = await sessionRes.json();
        if (
          typeof sessionData === "object" &&
          sessionData !== null &&
          "crawl" in sessionData
        ) {
          setCrawlResult(sessionData.crawl as CrawlResult);
        }
        if (
          typeof sessionData === "object" &&
          sessionData !== null &&
          "startUrl" in sessionData &&
          typeof sessionData.startUrl === "string"
        ) {
          setStartUrl(sessionData.startUrl);
        }
      }

      setIsModalOpen(false);
      resetModalState(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate script.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  const handleRunDemo = useCallback(async () => {
    if (!sessionId || !script) return;

    setIsRunning(true);
    setRunFrames({});
    setRunResults({});
    setLiveVerification({});

    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, stopOnError }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Failed to start run.";
        throw new Error(message);
      }

      const runId =
        typeof data === "object" &&
        data !== null &&
        "runId" in data &&
        typeof data.runId === "string"
          ? data.runId
          : null;
      if (!runId) throw new Error("No run ID returned.");

      closeRunStream();
      const es = new EventSource(`/api/run/${runId}/events`);
      runEventSourceRef.current = es;

      es.onmessage = (event) => {
        const parsed: unknown = JSON.parse(event.data);
        if (typeof parsed !== "object" || parsed === null) return;

        if ("type" in parsed) {
          switch (parsed.type) {
            case "preflight": {
              const e = parsed as unknown as {
                results: Array<
                  | { stepNumber: number; status: "skipped" }
                  | ({ stepNumber: number } & Verification)
                >;
              };
              const live: Record<number, Verification> = {};
              for (const item of e.results) {
                if (item.status !== "skipped" && "matchCount" in item) {
                  live[item.stepNumber] = {
                    status: item.status,
                    checkedAt: item.checkedAt,
                    matchCount: item.matchCount,
                    note: item.note,
                    source: "live",
                  };
                }
              }
              setLiveVerification(live);
              break;
            }
            case "step-start": {
              const e = parsed as unknown as { stepNumber: number };
              const step = script.steps.find(
                (s) => s.stepNumber === e.stepNumber,
              );
              if (step) handleActiveStepChange(step.id);
              break;
            }
            case "frame": {
              const e = parsed as unknown as { stepNumber: number; image: string };
              setRunFrames((prev) => ({
                ...prev,
                [e.stepNumber]: e.image,
              }));
              break;
            }
            case "step-done": {
              const e = parsed as unknown as {
                stepNumber: number;
                assertPassed: boolean;
              };
              setRunResults((prev) => ({
                ...prev,
                [e.stepNumber]: { stepNumber: e.stepNumber, assertPassed: e.assertPassed },
              }));
              break;
            }
            case "step-error": {
              const e = parsed as unknown as {
                stepNumber: number;
                message: string;
                callLog?: string[];
              };
              setRunResults((prev) => ({
                ...prev,
                [e.stepNumber]: {
                  stepNumber: e.stepNumber,
                  error: e.message,
                  callLog: e.callLog ?? [],
                },
              }));
              break;
            }
            case "run-done":
              setIsRunning(false);
              closeRunStream();
              break;
          }
        }
      };

      es.onerror = () => {
        setIsRunning(false);
        closeRunStream();
      };
    } catch (err) {
      setIsRunning(false);
      setError(err instanceof Error ? err.message : "Failed to run demo.");
    }
  }, [sessionId, script, stopOnError]);

  function handleStopRun() {
    closeRunStream();
    setIsRunning(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      <Header script={script} onNewScript={() => setIsModalOpen(true)} />

      {isModalOpen && (
        <UrlInputModal
          isLoading={isLoading}
          isCrawling={isCrawling}
          crawlProgress={crawlProgress}
          crawlComplete={crawlComplete}
          error={error}
          onClose={() => {
            if (!isLoading && !isCrawling) {
              setIsModalOpen(false);
              resetModalState();
            }
          }}
          onCrawl={handleCrawl}
          onGenerate={handleGenerate}
        />
      )}

      <main className="flex flex-1 flex-col">
        {script ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
            <ScriptEditor
              script={script}
              catalog={catalog}
              activeStepId={activeStepId}
              liveVerification={liveVerification}
              onScriptChange={handleScriptChange}
              onActiveStepChange={handleActiveStepChange}
            />
            <ScriptPreview
              steps={script.steps}
              activeStepId={activeStepId}
              onActiveStepChange={handleActiveStepChange}
              crawlScreenshots={crawlScreenshots}
              runFrames={runFrames}
              runResults={runResults}
              isRunning={isRunning}
              stopOnError={stopOnError}
              onStopOnErrorChange={setStopOnError}
              onRunDemo={handleRunDemo}
              onStopRun={handleStopRun}
              sessionId={sessionId}
            />
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8">
            <div className="max-w-md text-center">
              <p className="text-4xl">🌐</p>
              <h2 className="mt-5 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                No demo script loaded
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Enter a product URL to generate a grounded browser demo script.
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-6 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
              >
                Create Script
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
