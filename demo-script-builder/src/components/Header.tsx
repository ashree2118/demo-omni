"use client";

import { describeLocator } from "@/lib/locator/describe";
import type { DemoScript } from "@/types/script";
import { Copy, Download, FilePlus, Check } from "lucide-react";
import { useState } from "react";

const PROJECT_TITLE = "Omnisavant Demo Script Builder";

type HeaderProps = {
  script: DemoScript | null;
  onNewScript: () => void;
};

function formatScriptAsMarkdown(script: DemoScript): string {
  const lines: string[] = [
    `# ${script.title}`,
    "",
    `**Product:** ${script.product}`,
    `**Estimated duration:** ${script.estimatedDurationSeconds} seconds`,
    "",
    "## Overview",
    "",
    script.overview,
    "",
    "## Steps",
    "",
  ];

  for (const step of script.steps) {
    lines.push(`### Step ${step.stepNumber}: ${step.title}`);
    lines.push("");
    lines.push(`- **Action:** \`${step.actionType}\``);
    if (step.actionType === "navigate") {
      lines.push(`- **URL:** \`${step.url ?? ""}\``);
    } else {
      lines.push(
        `- **Target:** \`${describeLocator(step.locator)}\` (${step.verification.status})`,
      );
    }
    lines.push(`- **Narration:** ${step.agentNarration}`);
    lines.push(`- **Expected outcome:** ${step.expectedOutcome.text}`);

    if (step.anticipatedQnA.length > 0) {
      lines.push("- **Anticipated Q&A:**");
      for (const qna of step.anticipatedQnA) {
        lines.push(`  - **Q:** ${qna.question}`);
        lines.push(`    **A:** ${qna.suggestedAnswer}`);
      }
    }

    lines.push("");
  }

  return lines.join("\n").trimEnd();
}

function downloadScriptJson(script: DemoScript) {
  const slug = script.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const filename = `${slug || "demo-script"}.json`;
  const blob = new Blob([JSON.stringify(script, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function Header({ script, onNewScript }: HeaderProps) {
  const [copied, setCopied] = useState(false);

  const productName = script?.product ?? "No product";
  const stepCount = script?.steps.length ?? 0;
  const hasScript = script !== null;

  async function handleCopyMarkdown() {
    if (!script) return;

    await navigator.clipboard.writeText(formatScriptAsMarkdown(script));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function handleExportJson() {
    if (!script) return;
    downloadScriptJson(script);
  }

  return (
    <header className="relative z-10 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {PROJECT_TITLE}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="truncate text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {script?.title ?? "Untitled Script"}
            </h1>
            <span className="text-sm text-zinc-500 dark:text-zinc-400">
              {productName}
            </span>
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {stepCount} {stepCount === 1 ? "step" : "steps"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNewScript}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <FilePlus className="h-4 w-4" aria-hidden="true" />
            New Script
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            disabled={!hasScript}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? "Copied!" : "Copy Markdown"}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!hasScript}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON
          </button>
        </div>
      </div>
    </header>
  );
}
